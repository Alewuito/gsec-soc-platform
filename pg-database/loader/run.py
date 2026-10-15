#!/usr/bin/env python3
"""Carga del dataset «Incidente en el GSEC» en PostgreSQL, normalizado a OCSF.

    python run.py load      (por defecto)  clona el repo, descarga+verifica, normaliza y carga
    python run.py inspect [fuente]         muestra como se mapearia cada fuente (sin tocar la BD)

Es idempotente y reanudable: cada fichero se carga en su propia transaccion y se registra en
ocsf.load_log; cada release completada, en ocsf.dataset_state. Volver a ejecutarlo no repite
descargas ni cargas ya hechas. Se conecta con el usuario r/w (que solo puede SELECT/INSERT en
`ocsf`), nunca con el admin.
"""
from __future__ import annotations

import json
import os
import re
import shutil
import subprocess
import sys
import time
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Iterator

import duckdb
import psycopg
import yaml

import ocsf

DATA = Path(os.environ.get("DATASET_DIR", "/data"))
REPO_DIR = DATA / "repo"
OUT = DATA / "output"
MARKERS = DATA / ".fetched"
BATCH = 5000
SUPPORTED = re.compile(r"\.(csv|tsv|parquet|json|jsonl|ndjson)(\.gz)?$", re.I)
IGNORED = re.compile(r"(readme|manifest|sha256sums|\.md$|\.txt$)", re.I)
EVENT_COLS = ("time, class_uid, class_name, category_uid, category_name, activity_id, activity_name, type_uid, "
              "severity_id, status_id, action_id, message, src_ip, src_port, dst_ip, dst_port, protocol_name, "
              "user_name, hostname, source, dataset_tag, source_file, source_row, event")


def log(msg: str) -> None:
    print(f"[loader] {msg}", flush=True)


def env_bool(name: str, default: bool) -> bool:
    raw = os.environ.get(name)
    return default if raw is None or raw == "" else raw.strip().lower() in ("1", "true", "yes", "on")


@dataclass
class Config:
    autoload: bool = True
    git_url: str = "https://github.com/SergioCyber/malackathon-2026-incidente-gsec.git"
    git_ref: str = ""
    release_repo: str = ""
    release_tag: str = ""
    only: str = ""
    from_dir: str = ""
    waves: list[int] = field(default_factory=list)
    waves_auto: bool = True
    purge: bool = False
    ignore_errors: bool = True
    version: str = ocsf.OCSF_VERSION_DEFAULT
    sources: dict[str, Any] = field(default_factory=dict)

    @classmethod
    def load(cls) -> "Config":
        cfg = cls()
        path = Path(os.environ.get("OCSF_MAPPINGS", "/app/mappings.yaml"))
        yml: dict = {}
        if path.is_file():
            yml = yaml.safe_load(path.read_text(encoding="utf-8")) or {}
        cfg.sources = yml.get("sources") or {}
        cfg.version = os.environ.get("OCSF_VERSION") or str(yml.get("ocsf_version") or cfg.version)
        cfg.autoload = env_bool("DATASET_AUTOLOAD", True)
        cfg.git_url = os.environ.get("DATASET_GIT_URL") or cfg.git_url
        cfg.git_ref = os.environ.get("DATASET_GIT_REF", "")
        cfg.release_repo = os.environ.get("DATASET_RELEASE_REPO", "")
        cfg.release_tag = os.environ.get("DATASET_TAG", "")
        cfg.only = os.environ.get("DATASET_ONLY", "")
        cfg.from_dir = os.environ.get("DATASET_FROM_DIR", "")
        cfg.purge = env_bool("DATASET_PURGE", False)
        cfg.ignore_errors = env_bool("LOAD_IGNORE_ERRORS", True)
        waves = os.environ.get("DATASET_WAVES", "auto").strip().lower()
        if waves in ("", "none", "no", "0"):
            cfg.waves, cfg.waves_auto = [], False
        elif waves == "auto":
            cfg.waves, cfg.waves_auto = [1, 2, 3], True
        else:
            cfg.waves, cfg.waves_auto = sorted({int(w) for w in waves.split(",") if w.strip()}), False
            if any(w not in (1, 2, 3) for w in cfg.waves):
                sys.exit("DATASET_WAVES solo admite 1, 2, 3, 'auto' o vacio")
        return cfg


# ------------------------------------------------------------------------------------------
# Descarga: git clone + fetch_dataset.py del propio reto
# ------------------------------------------------------------------------------------------
def ensure_repo(cfg: Config) -> Path:
    script = REPO_DIR / "starter-kit" / "fetch_dataset.py"
    if script.is_file():
        return script
    if REPO_DIR.exists():
        shutil.rmtree(REPO_DIR)
    log(f"git clone {cfg.git_url}")
    clone = ["git", "clone", "--quiet"] + ([] if cfg.git_ref else ["--depth", "1"]) + [cfg.git_url, str(REPO_DIR)]
    subprocess.run(clone, check=True)
    if cfg.git_ref:
        subprocess.run(["git", "-C", str(REPO_DIR), "checkout", "--quiet", cfg.git_ref], check=True)
    head = subprocess.run(["git", "-C", str(REPO_DIR), "rev-parse", "--short", "HEAD"], capture_output=True, text=True)
    log(f"repo en {head.stdout.strip()}")
    if not script.is_file():
        sys.exit(f"No existe {script} en el repositorio clonado")
    return script


def run_fetch(cfg: Config, script: Path, wave: int | None) -> int:
    cmd = [sys.executable, str(script), "--dest", str(OUT)]
    if cfg.release_repo:
        cmd += ["--repo", cfg.release_repo]
    if cfg.from_dir:
        cmd += ["--from-dir", cfg.from_dir]
    if wave is not None:
        cmd += ["--wave", str(wave)]
    else:
        if cfg.release_tag:
            cmd += ["--tag", cfg.release_tag]
        if cfg.only:
            cmd += ["--only", cfg.only]
    # El script viene de un repo de terceros: se ejecuta SIN las credenciales de la BD.
    keep = ("PATH", "HOME", "LANG", "LC_ALL", "SSL_CERT_FILE", "SSL_CERT_DIR", "HTTP_PROXY", "HTTPS_PROXY",
            "NO_PROXY", "http_proxy", "https_proxy", "no_proxy")
    env = {k: v for k, v in os.environ.items() if k in keep}
    log("ejecutando " + " ".join(cmd[1:]))
    return subprocess.run(cmd, cwd=REPO_DIR, env=env).returncode


# ------------------------------------------------------------------------------------------
# Lectura de ficheros (CSV / Parquet / JSON / JSONL, con o sin .gz) via DuckDB
# ------------------------------------------------------------------------------------------
def discover(base: Path) -> Iterator[tuple[str, Path]]:
    for path in sorted(p for p in base.rglob("*") if p.is_file()):
        rel = path.relative_to(base)
        if not SUPPORTED.search(path.name):
            if not IGNORED.search(path.name):
                log(f"  (se omite {rel.as_posix()}: formato no soportado)")
            continue
        source = rel.parts[0] if len(rel.parts) > 1 else SUPPORTED.sub("", path.name)
        yield source, path


def read_rows(path: Path, ignore_errors: bool = False, limit: int | None = None) -> Iterator[dict]:
    p = str(path).replace("'", "''")
    name = path.name.lower()
    ign = "true" if ignore_errors else "false"
    json_mode = False
    if re.search(r"\.parquet$", name):
        query = f"SELECT * FROM read_parquet('{p}')"
    elif re.search(r"\.(csv|tsv)(\.gz)?$", name):
        # strict_mode=false + ignore_errors: el dataset trae lineas malformadas a proposito y
        # DuckDB autodetecta strict_mode=true en algunos ficheros (p. ej. proxy), abortando la
        # lectura. Hay que desactivarlo explicitamente (los datos son hostiles).
        query = (f"SELECT * FROM read_csv('{p}', header=true, all_varchar=true, ignore_errors={ign}, "
                 f"strict_mode=false, max_line_size=1048576)")
    else:
        # JSONL: se lee como líneas de texto y se descartan las que no son JSON válido. El
        # dataset incluye a propósito líneas físicamente malformadas y `read_json_objects`
        # aborta con ellas aunque `ignore_errors` esté activo (hay que ser tolerante: los
        # datos son hostiles). `delim` usa un carácter de control que no aparece en el JSON,
        # así que cada línea física es una fila; `json_valid` filtra las corruptas.
        json_mode = True
        query = (f"SELECT line FROM read_csv('{p}', columns={{'line': 'VARCHAR'}}, delim='\\x01', "
                 f"quote='', escape='', header=false, ignore_errors=true, strict_mode=false, "
                 f"max_line_size=1048576) WHERE json_valid(line)")
    con = duckdb.connect(":memory:")
    try:
        cur = con.execute(query)
        cols = [d[0] for d in cur.description]
        seen = 0
        while True:
            batch = cur.fetchmany(BATCH)
            if not batch:
                break
            for r in batch:
                if json_mode:
                    try:
                        obj = json.loads(r[0])
                    except (ValueError, TypeError):
                        continue  # red de seguridad: no debería llegar aquí (json_valid lo filtra)
                    yield ocsf.flatten(obj) if isinstance(obj, dict) else {"value": obj}
                else:
                    yield ocsf.flatten(dict(zip(cols, r)))
                seen += 1
                if limit is not None and seen >= limit:
                    return
    finally:
        con.close()


# ------------------------------------------------------------------------------------------
# Carga
# ------------------------------------------------------------------------------------------
def load_file(conn: psycopg.Connection, cfg: Config, tag: str, source: str, base: Path, path: Path) -> int:
    rel = path.relative_to(base).as_posix()
    if conn.execute("SELECT 1 FROM ocsf.load_log WHERE dataset_tag = %s AND source_file = %s",
                    (tag, rel)).fetchone():
        log(f"  {rel}: ya cargado, se omite")
        return 0
    class_key = ocsf.classify_source(source, cfg.sources)
    is_ctx = class_key == "context"
    aliases = (cfg.sources.get(source) or {}).get("aliases")
    normalizer = None if is_ctx else ocsf.Normalizer(class_key, source, cfg.version, aliases)
    n = 0
    t0 = time.time()
    with conn.transaction():
        conn.execute("SET LOCAL synchronous_commit = off")
        with conn.cursor() as cur:
            sql = ("COPY ocsf.context (source, dataset_tag, source_file, source_row, data) FROM STDIN" if is_ctx
                   else f"COPY ocsf.event ({EVENT_COLS}) FROM STDIN")
            with cur.copy(sql) as cp:
                for n, row in enumerate(read_rows(path, cfg.ignore_errors), 1):
                    if is_ctx:
                        cp.write_row((source, tag, rel, n, ocsf.to_json(ocsf.jsonable(row))))
                        continue
                    c, ev = normalizer.normalize(row)  # type: ignore[union-attr]
                    cp.write_row((c["time"], c["class_uid"], c["class_name"], c["category_uid"], c["category_name"],
                                  c["activity_id"], c["activity_name"], c["type_uid"], c["severity_id"],
                                  c["status_id"], c["action_id"], c["message"], c["src_ip"], c["src_port"],
                                  c["dst_ip"], c["dst_port"], c["protocol_name"], c["user_name"], c["hostname"],
                                  source, tag, rel, n, ocsf.to_json(ev)))
            cur.execute(
                "INSERT INTO ocsf.load_log (dataset_tag, source, source_file, kind, class_uid, rows_loaded, ocsf_version)"
                " VALUES (%s, %s, %s, %s, %s, %s, %s)",
                (tag, source, rel, "context" if is_ctx else "event",
                 None if is_ctx else ocsf.CLASSES[class_key].uid, n, cfg.version))
    kind = "contexto" if is_ctx else f"{ocsf.CLASSES[class_key].name} ({ocsf.CLASSES[class_key].uid})"
    log(f"  {rel}: {n:,} filas -> {kind} en {time.time() - t0:.1f}s")
    return n


def load_tag(conn: psycopg.Connection, cfg: Config, tag: str, base: Path) -> None:
    files = list(discover(base))
    if not files:
        sys.exit(f"No hay ficheros de datos soportados en {base}")
    log(f"{tag}: {len(files)} ficheros en {len({s for s, _ in files})} fuentes")
    for source, path in files:
        load_file(conn, cfg, tag, source, base, path)
    nfiles, nrows = conn.execute(
        "SELECT count(*), coalesce(sum(rows_loaded), 0) FROM ocsf.load_log WHERE dataset_tag = %s", (tag,)).fetchone()
    conn.execute("INSERT INTO ocsf.dataset_state (dataset_tag, files, rows_loaded) VALUES (%s, %s, %s)",
                 (tag, nfiles, nrows))
    log(f"{tag}: completada ({nfiles} ficheros, {nrows:,} filas)")


def connect() -> psycopg.Connection:
    params = dict(host=os.environ.get("PGHOST", "postgres"), port=int(os.environ.get("PGPORT", "5432")),
                  dbname=os.environ["POSTGRES_DB"], user=os.environ["DB_RW_USER"],
                  password=os.environ["DB_RW_PASSWORD"], application_name="dataset-loader", autocommit=True)
    deadline = time.time() + 180
    while True:
        try:
            return psycopg.connect(**params)
        except psycopg.OperationalError as exc:
            if time.time() > deadline:
                raise
            log(f"esperando a PostgreSQL ({str(exc).splitlines()[0]})")
            time.sleep(3)


def cmd_load(cfg: Config) -> int:
    if not cfg.autoload:
        log("DATASET_AUTOLOAD=false: no se hace nada")
        return 0
    conn = connect()
    done = {r[0] for r in conn.execute("SELECT dataset_tag FROM ocsf.dataset_state").fetchall()}
    plan: list[tuple[str, int | None]] = [("public", None)] + [(f"wave{w}", w) for w in cfg.waves]
    if all(tag in done for tag, _ in plan):
        log("dataset ya cargado: nada que hacer")
        return 0
    script: Path | None = None
    missing_explicit = False
    MARKERS.mkdir(parents=True, exist_ok=True)
    for tag, wave in plan:
        if tag in done:
            log(f"{tag}: ya cargada")
            continue
        base = OUT / "public" if wave is None else OUT / "waves" / tag
        marker = MARKERS / tag
        if not (marker.exists() and base.is_dir()):
            script = script or ensure_repo(cfg)
            rc = run_fetch(cfg, script, wave)
            if rc != 0:
                if wave is not None and rc == 2:
                    log(f"{tag}: todavia no esta disponible (fetch_dataset.py salio con 2)")
                    missing_explicit |= not cfg.waves_auto
                    continue
                log(f"fetch_dataset.py fallo con codigo {rc}")
                return rc
            marker.touch()
        load_tag(conn, cfg, tag, base)
        if cfg.purge:
            shutil.rmtree(base, ignore_errors=True)
            log(f"{tag}: ficheros descargados eliminados (DATASET_PURGE=true)")
    return 2 if missing_explicit else 0


def cmd_inspect(cfg: Config, only: str | None) -> int:
    bases = [OUT / "public"] + sorted((OUT / "waves").glob("wave*"))
    shown = False
    for base in bases:
        if not base.is_dir():
            continue
        seen: set[str] = set()
        for source, path in discover(base):
            if source in seen or (only and source != only):
                continue
            seen.add(source)
            shown = True
            key = ocsf.classify_source(source, cfg.sources)
            rows = list(read_rows(path, True, limit=200))
            print(f"\n=== {base.name}/{source}  ({path.name})  ->  {key}")
            if not rows:
                print("  (fichero vacio)")
                continue
            if key == "context":
                print("  contexto: se guarda tal cual en ocsf.context.data. Columnas:", ", ".join(rows[0].keys()))
                continue
            n = ocsf.Normalizer(key, source, cfg.version, (cfg.sources.get(source) or {}).get("aliases"))
            res = n.resolver(tuple(rows[0].keys()))
            for f, col in res.fields.items():
                print(f"  {f:<14} <- {col}")
            rest = [k for k in rows[0] if k not in res.consumed]
            print(f"  SIN MAPEAR ({len(rest)}): {', '.join(rest) or '-'}   (iran a event.unmapped)")
            print("  ejemplo:", ocsf.to_json(n.normalize(rows[0])[1])[:900])
    if not shown:
        print(f"No hay datos en {OUT}. Ejecuta primero `load`.")
        return 1
    return 0


def main(argv: list[str]) -> int:
    cfg = Config.load()
    cmd = argv[1] if len(argv) > 1 else "load"
    if cmd == "load":
        return cmd_load(cfg)
    if cmd == "inspect":
        return cmd_inspect(cfg, argv[2] if len(argv) > 2 else None)
    print(__doc__)
    return 1


if __name__ == "__main__":
    sys.exit(main(sys.argv))
