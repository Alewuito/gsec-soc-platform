"""Normalizacion de eventos del dataset a OCSF.

Diseno: el formato real de cada fuente no se conoce de antemano, asi que el mapeo es
*por alias de columna* (insensible a mayusculas y separadores: `src_ip`, `SrcIP` y
`source.ip` son la misma cosa) y se puede corregir sin tocar codigo en `mappings.yaml`.
Lo que no se reconoce nunca se pierde: va a `unmapped` (atributo estandar de OCSF).

Clases soportadas (IDs de OCSF 1.x):
  4001 Network Activity · 4002 HTTP Activity · 4003 DNS Activity
  3002 Authentication   · 1007 Process Activity · 1001 File System Activity
  0    Base Event (fuentes sin clase conocida: campos comunes + unmapped)

Las fuentes de "contexto" (inventario, usuarios...) no son eventos: se guardan como JSON.
Los timestamps sin zona horaria se asumen UTC.
"""
from __future__ import annotations

import ipaddress
import json
import math
import re
from dataclasses import dataclass
from datetime import datetime, timezone
from decimal import Decimal
from typing import Any
from zoneinfo import ZoneInfo

OCSF_VERSION_DEFAULT = "1.3.0"
VENDOR = "malackathon-2026-incidente-gsec"


def norm(name: str) -> str:
    """`Src_IP`, `src-ip`, `source.ip` -> `srcip` / `sourceip`."""
    return re.sub(r"[^a-z0-9]", "", str(name).lower())


# ------------------------------------------------------------------------------------------
# Clases OCSF
# ------------------------------------------------------------------------------------------
@dataclass(frozen=True)
class ClassSpec:
    key: str
    uid: int
    name: str
    category_uid: int
    category_name: str
    activities: dict[int, str]


CLASSES: dict[str, ClassSpec] = {c.key: c for c in [
    ClassSpec("network_activity", 4001, "Network Activity", 4, "Network Activity",
              {0: "Unknown", 1: "Open", 2: "Close", 3: "Reset", 4: "Fail", 5: "Refuse", 6: "Traffic", 99: "Other"}),
    ClassSpec("http_activity", 4002, "HTTP Activity", 4, "Network Activity",
              {0: "Unknown", 1: "Connect", 2: "Delete", 3: "Get", 4: "Head", 5: "Options", 6: "Post",
               7: "Put", 8: "Trace", 9: "Patch", 99: "Other"}),
    ClassSpec("dns_activity", 4003, "DNS Activity", 4, "Network Activity",
              {0: "Unknown", 1: "Query", 2: "Response", 6: "Traffic", 99: "Other"}),
    ClassSpec("authentication", 3002, "Authentication", 3, "Identity & Access Management",
              {0: "Unknown", 1: "Logon", 2: "Logoff", 3: "Authentication Ticket", 4: "Service Ticket Request",
               99: "Other"}),
    ClassSpec("process_activity", 1007, "Process Activity", 1, "System Activity",
              {0: "Unknown", 1: "Launch", 2: "Terminate", 3: "Open", 4: "Inject", 5: "Set User ID", 99: "Other"}),
    ClassSpec("file_activity", 1001, "File System Activity", 1, "System Activity",
              {0: "Unknown", 1: "Create", 2: "Read", 3: "Update", 4: "Delete", 5: "Rename", 99: "Other"}),
    ClassSpec("base_event", 0, "Base Event", 0, "Uncategorized", {0: "Unknown", 99: "Other"}),
]}

# Carpeta/fuente -> clase. Se evalua en orden; mappings.yaml tiene prioridad sobre esto.
SOURCE_RULES: list[tuple[str, str]] = [
    (r"context|ctx|cmdb|asset|inventor|usuario|users?$|directory|hr$|referen", "context"),
    (r"firewall|(^|_)fw|netflow|flow|conn", "network_activity"),
    (r"proxy|http|web|squid", "http_activity"),
    (r"dns|resolver", "dns_activity"),
    (r"auth|login|logon|kerberos|ldap|sso|iam", "authentication"),
    (r"proc|edr|sysmon|endpoint", "process_activity"),
    (r"file|fim", "file_activity"),
]

# Fuentes cuyos timestamps vienen en hora LOCAL sin zona (el resto es UTC). Se usa para
# interpretarlas correctamente: p. ej. `badges.ts_local` es Europe/Madrid (la ventana del
# dataset cae entera en CEST, pero se resuelve con la base de datos de zonas para no fallar
# si se cruza el cambio de hora).
SOURCE_TZ: dict[str, str] = {
    "badges": "Europe/Madrid",
}

# ------------------------------------------------------------------------------------------
# Alias de columnas (ya normalizados con `norm`)
# ------------------------------------------------------------------------------------------
COMMON: dict[str, list[str]] = {
    "time": ["timestamp", "time", "ts", "eventtime", "datetime", "date", "timegenerated", "logtime",
             "starttime", "receivedat", "createdat", "eventtimestamp", "timestampms", "tslocal"],
    "message": ["message", "msg", "description", "summary", "rawlog", "raw", "log"],
    "severity": ["severity", "severityid", "level", "loglevel", "priority", "sev"],
    "user": ["user", "username", "usr", "account", "accountname", "userid", "subjectusername",
             "targetusername", "srcuser", "sourceuser", "login", "principal", "uname"],
}
ENDPOINTS: dict[str, list[str]] = {
    "src_ip": ["srcip", "sourceip", "srcaddr", "srcaddress", "sourceaddress", "src", "clientip",
               "clientaddress", "idorigh", "saddr", "ipsrc", "ipsource", "originip"],
    "src_port": ["srcport", "sourceport", "sport", "clientport", "idorigp"],
    "dst_ip": ["dstip", "destip", "destinationip", "dstaddr", "dstaddress", "destinationaddress", "destaddr",
               "dst", "dest", "serverip", "idresph", "daddr", "ipdst", "ipdestination", "responderip"],
    "dst_port": ["dstport", "destport", "destinationport", "dport", "serverport", "idrespp"],
    "protocol": ["protocol", "proto", "ipprotocol", "transport", "l4proto", "protocolname", "ipproto"],
    "bytes_in": ["bytesin", "bytesrecv", "bytesreceived", "bytestoclient", "rbytes", "respbytes",
                 "rcvdbytes", "receivedbytes", "bytesdst", "destbytes", "bytesrx", "dstbytes"],
    "bytes_out": ["bytesout", "bytessent", "bytessend", "bytestoserver", "sbytes", "origbytes",
                  "sentbytes", "bytessrc", "srcbytes", "bytestx"],
    "bytes_total": ["bytes", "totalbytes"],
}
SPECIFIC: dict[str, dict[str, list[str]]] = {
    "network_activity": {
        **ENDPOINTS,
        "src_host": ["srchostname", "srchost", "sourcehostname", "sourcehost", "clienthostname", "hostname", "host"],
        "dst_host": ["dsthostname", "dsthost", "desthostname", "destinationhostname", "serverhostname"],
        "action": ["action", "fwaction", "disposition", "verdict", "decision", "outcome"],
        "state": ["state", "connectionstate", "conntype", "eventtype", "event", "subtype"],
        "rule": ["rule", "rulename", "ruleid", "policy", "policyname", "policyid", "firewallrule", "acl"],
        "app": ["app", "application", "appname", "service"],
    },
    "http_activity": {
        **ENDPOINTS,
        "src_host": ["srchostname", "srchost", "clienthostname", "devicename", "computername"],
        "url_host": ["host", "hostname", "domain", "fqdn", "urlhost", "destinationhostname", "dsthostname"],
        "method": ["method", "httpmethod", "requestmethod", "verb", "csmethod"],
        "url": ["url", "uri", "requesturl", "fullurl", "requesturi", "csuri"],
        "status_code": ["statuscode", "httpstatus", "httpstatuscode", "responsecode", "status", "scstatus", "code"],
        "user_agent": ["useragent", "ua", "httpuseragent", "csuseragent"],
        "referrer": ["referer", "referrer", "httpreferer"],
        "content_type": ["contenttype", "mimetype", "mime"],
        "action": ["action", "proxyaction", "disposition", "verdict", "filterresult", "decision"],
    },
    "dns_activity": {
        **ENDPOINTS,
        "src_host": ["srchostname", "srchost", "clienthostname", "devicename", "computername", "hostname"],
        "query": ["query", "qname", "queryname", "domain", "dnsquery", "question", "fqdn"],
        "qtype": ["qtype", "querytype", "dnstype", "rrtype", "type"],
        "rcode": ["rcode", "rcodename", "dnsrcode", "responsecode"],
        "answers": ["answers", "answer", "rdata", "resolvedip", "addresses", "response"],
    },
    "authentication": {
        **ENDPOINTS,
        "device_host": ["hostname", "host", "computername", "devicename", "machine", "workstation", "dsthostname"],
        "src_host": ["srchostname", "srchost", "sourcehostname", "clienthostname"],
        "event": ["event", "eventtype", "eventname", "action", "activity", "eventid"],
        "result": ["result", "outcome", "status", "success", "eventresult", "authresult", "disposition"],
        "logon_type": ["logontype", "authtype"],
        "auth_protocol": ["authprotocol", "authpackage", "authmethod"],
        "domain": ["domain", "userdomain", "targetdomain"],
    },
    "process_activity": {
        "device_host": ["hostname", "host", "computername", "devicename", "machine", "workstation"],
        "event": ["event", "eventtype", "eventname", "action", "activity", "eventid"],
        "pid": ["pid", "processid", "processpid", "newprocessid"],
        "ppid": ["ppid", "parentpid", "parentprocessid"],
        "process_name": ["process", "processname", "image", "exe", "imagename", "newprocessname"],
        "cmd_line": ["commandline", "cmdline", "cmd", "processcommandline", "command"],
        "parent_name": ["parentimage", "parentprocessname", "parentprocess", "parent"],
        "parent_cmd": ["parentcommandline", "parentcmdline"],
        "path": ["path", "processpath", "imagepath", "exepath"],
    },
    "file_activity": {
        "device_host": ["hostname", "host", "computername", "devicename", "machine", "workstation"],
        "event": ["event", "eventtype", "eventname", "action", "activity", "operation", "op"],
        "path": ["path", "filepath", "file", "filename", "targetfilename", "objectname"],
        "process_name": ["process", "processname", "image", "exe"],
    },
    "base_event": {
        **ENDPOINTS,
        "device_host": ["hostname", "host", "computername", "devicename", "machine", "workstation"],
    },
}


# ------------------------------------------------------------------------------------------
# Conversores de valor (tolerantes: devuelven None si no pueden)
# ------------------------------------------------------------------------------------------
def clean(value: Any) -> Any:
    """Normaliza un valor crudo: '' -> None, quita NUL (Postgres no los admite), NaN -> None."""
    if value is None:
        return None
    if isinstance(value, str):
        value = value.replace("\x00", "").strip()
        return value or None
    if isinstance(value, float) and (math.isnan(value) or math.isinf(value)):
        return None
    return value


def jsonable(value: Any) -> Any:
    """Convierte cualquier valor devuelto por DuckDB/JSON en algo serializable y seguro para jsonb."""
    value = clean(value)
    if value is None or isinstance(value, (bool, int, float, str)):
        return value
    if isinstance(value, datetime):
        return value.isoformat()
    if isinstance(value, Decimal):
        return str(value)
    if isinstance(value, dict):
        return {str(k).replace("\x00", ""): jsonable(v) for k, v in value.items()}
    if isinstance(value, (list, tuple, set)):
        return [jsonable(v) for v in value]
    if isinstance(value, (bytes, bytearray)):
        return bytes(value).hex()
    return str(value).replace("\x00", "")


_TIME_FORMATS = (
    "%d/%b/%Y:%H:%M:%S %z", "%Y-%m-%d %H:%M:%S,%f", "%Y-%m-%d %H:%M:%S.%f", "%Y-%m-%d %H:%M:%S",
    "%Y/%m/%d %H:%M:%S", "%d/%m/%Y %H:%M:%S", "%m/%d/%Y %H:%M:%S", "%d-%m-%Y %H:%M:%S", "%Y%m%d%H%M%S",
)


def _from_epoch(x: float) -> datetime | None:
    a = abs(x)
    for limit, div in ((1e11, 1), (1e14, 1e3), (1e17, 1e6), (float("inf"), 1e9)):
        if a < limit:
            try:
                return datetime.fromtimestamp(x / div, tz=timezone.utc)
            except (OverflowError, OSError, ValueError):
                return None
    return None


def _localize(dt: datetime, assume_tz: str | None) -> datetime:
    """Da zona a un datetime ingenuo: la indicada (p. ej. Europe/Madrid) o UTC por defecto."""
    if assume_tz:
        try:
            return dt.replace(tzinfo=ZoneInfo(assume_tz))
        except Exception:  # zona desconocida: no romper la carga
            pass
    return dt.replace(tzinfo=timezone.utc)


def parse_time(value: Any, assume_tz: str | None = None) -> datetime | None:
    value = clean(value)
    if value is None:
        return None
    if isinstance(value, datetime):
        return value if value.tzinfo else _localize(value, assume_tz)
    if isinstance(value, bool):
        return None
    if isinstance(value, (int, float, Decimal)):
        return _from_epoch(float(value))
    s = str(value).strip()
    if re.fullmatch(r"-?\d+(\.\d+)?", s):
        return _from_epoch(float(s))
    try:
        dt = datetime.fromisoformat(s.replace("Z", "+00:00"))
    except ValueError:
        dt = None
        for fmt in _TIME_FORMATS:
            try:
                dt = datetime.strptime(s, fmt)
                break
            except ValueError:
                continue
    if dt is None:
        return None
    return dt if dt.tzinfo else _localize(dt, assume_tz)


def parse_ip(value: Any) -> str | None:
    value = clean(value)
    if value is None:
        return None
    try:
        return str(ipaddress.ip_address(str(value).strip().strip("[]")))
    except ValueError:
        return None


def parse_int(value: Any, lo: int | None = None, hi: int | None = None) -> int | None:
    value = clean(value)
    if value is None or isinstance(value, bool):
        return None
    try:
        n = int(float(str(value).replace(",", "")))
    except (ValueError, OverflowError):
        return None
    if (lo is not None and n < lo) or (hi is not None and n > hi):
        return None
    return n


_PROTO_NUM = {"icmp": 1, "igmp": 2, "tcp": 6, "udp": 17, "gre": 47, "esp": 50, "icmpv6": 58, "sctp": 132,
              "ipv6-icmp": 58}


def parse_protocol(value: Any) -> tuple[int | None, str | None]:
    value = clean(value)
    if value is None:
        return None, None
    s = str(value).strip().lower()
    if s.isdigit():
        n = int(s)
        name = next((k for k, v in _PROTO_NUM.items() if v == n), None)
        return (n if 0 <= n <= 255 else None), name
    return _PROTO_NUM.get(s), s


_SEVERITY = [
    (r"info|notice|debug|trace", 1), (r"low|minor", 2), (r"med|moder|warn", 3),
    (r"crit|emerg|alert", 5), (r"high|major|error|err", 4), (r"fatal", 6),
]
SEVERITY_NAMES = {0: "Unknown", 1: "Informational", 2: "Low", 3: "Medium", 4: "High", 5: "Critical", 6: "Fatal",
                  99: "Other"}


def parse_severity(value: Any) -> int:
    value = clean(value)
    if value is None:
        return 0
    s = str(value).strip().lower()
    if re.fullmatch(r"\d+(\.\d+)?", s):
        n = int(float(s))
        return n if 0 <= n <= 6 else 99
    for pattern, sid in _SEVERITY:
        if re.search(pattern, s):
            return sid
    return 99


def parse_action(value: Any) -> int:
    """OCSF action_id: 0 Unknown, 1 Allowed, 2 Denied, 99 Other."""
    value = clean(value)
    if value is None:
        return 0
    s = str(value).lower()
    if re.search(r"den|drop|block|reject|refus|reset|fail|discard|sinkhole", s):
        return 2
    if re.search(r"allow|permit|accept|pass|success|^ok$|built|establish|open|alert", s):
        return 1
    return 99


ACTION_NAMES = {0: "Unknown", 1: "Allowed", 2: "Denied", 99: "Other"}


def parse_status(value: Any) -> int | None:
    """OCSF status_id: 1 Success, 2 Failure, 99 Other."""
    value = clean(value)
    if value is None:
        return None
    if isinstance(value, bool):
        return 1 if value else 2
    s = str(value).strip().lower()
    if s in ("1", "true", "t", "yes", "y"):
        return 1
    if s in ("0", "false", "f", "no", "n"):
        return 2
    if re.search(r"fail|denied|error|invalid|reject|bad|unsuccess|locked|block", s):
        return 2
    if re.search(r"succe|ok|allow|accept|granted|logged", s):
        return 1
    return 99


def put(d: dict, key: str, value: Any) -> None:
    if value is not None and value != {} and value != []:
        d[key] = value


def endpoint(ip: Any, port: Any, host: Any) -> dict | None:
    e: dict = {}
    put(e, "ip", parse_ip(ip))
    put(e, "port", parse_int(port, 0, 65535))
    put(e, "hostname", clean(host))
    return e or None


# ------------------------------------------------------------------------------------------
# Resolucion de columnas
# ------------------------------------------------------------------------------------------
class Resolver:
    """Para un conjunto de claves de fila, decide que columna alimenta cada campo canonico."""

    def __init__(self, class_key: str, keys: tuple[str, ...], overrides: dict[str, list[str]] | None = None):
        wanted: dict[str, list[str]] = {**COMMON, **SPECIFIC.get(class_key, SPECIFIC["base_event"])}
        for field, aliases in (overrides or {}).items():
            wanted[field] = [norm(a) for a in aliases]  # el override REEMPLAZA los alias por defecto de ese campo
        by_norm: dict[str, str] = {}
        for k in keys:
            by_norm.setdefault(norm(k), k)
        self.fields: dict[str, str] = {}  # campo canonico -> clave real
        taken: set[str] = set()
        for field, aliases in wanted.items():
            for alias in aliases:
                real = by_norm.get(alias)
                if real is not None and real not in taken:
                    self.fields[field] = real
                    taken.add(real)
                    break
        self.consumed = frozenset(self.fields.values())


def flatten(row: dict, prefix: str = "") -> dict:
    """{'id': {'orig_h': 1}} -> {'id.orig_h': 1} (las listas se dejan tal cual)."""
    out: dict = {}
    for k, v in row.items():
        key = f"{prefix}{k}"
        if isinstance(v, dict) and v:
            out.update(flatten(v, key + "."))
        else:
            out[key] = v
    return out


# ------------------------------------------------------------------------------------------
# Normalizador de eventos
# ------------------------------------------------------------------------------------------
_HTTP_METHODS = {"CONNECT": 1, "DELETE": 2, "GET": 3, "HEAD": 4, "OPTIONS": 5, "POST": 6, "PUT": 7, "TRACE": 8,
                 "PATCH": 9}


def _http_activity(v: dict) -> int:
    m = clean(v.get("method"))
    if m is None:
        return 0
    return _HTTP_METHODS.get(str(m).strip().upper(), 99)


def _text(v: dict, *keys: str) -> str:
    return " ".join(str(v[k]) for k in keys if v.get(k) is not None).lower()


class Normalizer:
    def __init__(self, class_key: str, source: str, ocsf_version: str = OCSF_VERSION_DEFAULT,
                 overrides: dict[str, list[str]] | None = None):
        self.spec = CLASSES[class_key]
        self.source = source
        self.version = ocsf_version
        self.overrides = overrides or {}
        self._resolvers: dict[tuple[str, ...], Resolver] = {}

    def resolver(self, keys: tuple[str, ...]) -> Resolver:
        r = self._resolvers.get(keys)
        if r is None:
            r = self._resolvers[keys] = Resolver(self.spec.key, keys, self.overrides)
        return r

    def normalize(self, row: dict) -> tuple[dict, dict]:
        """row (ya aplanada) -> (columnas planas, evento OCSF anidado)."""
        res = self.resolver(tuple(row.keys()))
        v = {f: clean(row[k]) for f, k in res.fields.items()}
        unmapped = {k: jsonable(val) for k, val in row.items() if k not in res.consumed and clean(val) is not None}
        spec = self.spec
        ev: dict = {}
        status_id: int | None = None
        action_id: int | None = None
        activity_id = 0

        # Campos comunes
        t = parse_time(v.get("time"), SOURCE_TZ.get(self.source))
        if v.get("time") is not None and t is None:
            unmapped["_time_original"] = jsonable(v["time"])
        sev = parse_severity(v.get("severity"))
        user = v.get("user")
        message = v.get("message")
        src = dst = None
        proto_num = proto_name = None
        bytes_in = bytes_out = None
        hostname = None

        if spec.key in ("network_activity", "http_activity", "dns_activity", "authentication", "base_event"):
            src = endpoint(v.get("src_ip"), v.get("src_port"), v.get("src_host"))
            dst = endpoint(v.get("dst_ip"), v.get("dst_port"), v.get("dst_host") or v.get("url_host"))
            # Valor presente pero inconvertible (IP/puerto/bytes invalidos): se conserva en unmapped
            for f, ok in (("src_ip", parse_ip), ("dst_ip", parse_ip),
                          ("src_port", lambda x: parse_int(x, 0, 65535)), ("dst_port", lambda x: parse_int(x, 0, 65535)),
                          ("bytes_in", lambda x: parse_int(x, 0)), ("bytes_out", lambda x: parse_int(x, 0))):
                if v.get(f) is not None and ok(v[f]) is None:
                    unmapped[res.fields[f]] = jsonable(v[f])
            proto_num, proto_name = parse_protocol(v.get("protocol"))
            bytes_in, bytes_out = parse_int(v.get("bytes_in"), 0), parse_int(v.get("bytes_out"), 0)
            hostname = (src or {}).get("hostname") or v.get("device_host")
            if src:
                put(ev, "src_endpoint", src)
            if dst:
                put(ev, "dst_endpoint", dst)
            if proto_num is not None or proto_name:
                ci: dict = {}
                put(ci, "protocol_num", proto_num)
                put(ci, "protocol_name", proto_name)
                ev["connection_info"] = ci
            traffic: dict = {}
            put(traffic, "bytes_in", bytes_in)
            put(traffic, "bytes_out", bytes_out)
            total = parse_int(v.get("bytes_total"), 0)
            if total is None and (bytes_in is not None or bytes_out is not None):
                total = (bytes_in or 0) + (bytes_out or 0)
            put(traffic, "bytes", total)
            put(ev, "traffic", traffic)

        # Especifico por clase
        if spec.key == "network_activity":
            action_id = parse_action(v.get("action")) if v.get("action") is not None else None
            state = _text(v, "state")
            if action_id == 2:
                activity_id = 5
            elif re.search(r"clos|teardown|end|stop|fin", state):
                activity_id = 2
            elif re.search(r"open|built|start|creat|establish|begin", state):
                activity_id = 1
            else:
                activity_id = 6
            put(ev, "app_name", v.get("app"))
            if v.get("rule") is not None:
                ev["firewall_rule"] = {"name": str(v["rule"])}
            if user:
                ev["actor"] = {"user": {"name": str(user)}}

        elif spec.key == "http_activity":
            activity_id = _http_activity(v)
            action_id = parse_action(v.get("action")) if v.get("action") is not None else None
            code = parse_int(v.get("status_code"), 100, 599)
            if code is not None:
                status_id = 1 if code < 400 else 2
            elif action_id == 2:
                status_id = 2
            req: dict = {}
            put(req, "http_method", clean(v.get("method")) and str(v["method"]).upper())
            url: dict = {}
            raw_url = v.get("url")
            if raw_url is None:
                # El proxy publico trae scheme/host/path en columnas separadas (sin `url`):
                # se compone la URL completa a partir de ellas.
                scheme = clean(row.get("scheme"))
                host = v.get("url_host") or clean(row.get("host"))
                path = clean(row.get("path"))
                if host:
                    raw_url = f"{scheme}://{host}" if scheme else str(host)
                    if path:
                        raw_url += str(path)
            put(url, "url_string", raw_url)
            put(url, "hostname", v.get("url_host"))
            put(req, "url", url)
            put(req, "user_agent", v.get("user_agent"))
            put(req, "referrer", v.get("referrer"))
            put(ev, "http_request", req)
            resp: dict = {}
            put(resp, "code", code)
            put(resp, "content_type", v.get("content_type"))
            put(ev, "http_response", resp)
            if user:
                ev["actor"] = {"user": {"name": str(user)}}

        elif spec.key == "dns_activity":
            answers = v.get("answers")
            activity_id = 2 if (answers is not None or v.get("rcode") is not None) else 1
            q: dict = {}
            put(q, "hostname", v.get("query"))
            put(q, "type", v.get("qtype"))
            put(ev, "query", q)
            if answers is not None:
                items = answers if isinstance(answers, list) else re.split(r"[;,|\s]+", str(answers))
                ev["answers"] = [{"rdata": str(a)} for a in items if str(a).strip()]
            put(ev, "rcode", v.get("rcode"))
            if user:
                ev["actor"] = {"user": {"name": str(user)}}

        elif spec.key == "authentication":
            etext = _text(v, "event")
            if re.search(r"logoff|logout|signout|sign-out|4634|4647", etext):
                activity_id = 2
            elif re.search(r"ticket|tgt|4768|4769", etext):
                activity_id = 3
            elif etext or v.get("result") is not None or user:
                activity_id = 1
            status_id = parse_status(v.get("result"))
            if status_id is None and re.search(r"fail|4625", etext):
                status_id = 2
            u: dict = {}
            put(u, "name", str(user) if user else None)
            put(u, "domain", v.get("domain"))
            put(ev, "user", u)
            put(ev, "logon_type", v.get("logon_type"))
            if v.get("auth_protocol") is not None:
                ev["auth_protocol"] = str(v["auth_protocol"])

        elif spec.key == "process_activity":
            etext = _text(v, "event")
            activity_id = 2 if re.search(r"terminat|exit|stop|kill|end|4689", etext) else 1
            hostname = v.get("device_host")
            proc: dict = {}
            put(proc, "pid", parse_int(v.get("pid"), 0))
            put(proc, "name", v.get("process_name"))
            put(proc, "cmd_line", v.get("cmd_line"))
            put(proc, "file", {"path": str(v["path"])} if v.get("path") else None)
            parent: dict = {}
            put(parent, "pid", parse_int(v.get("ppid"), 0))
            put(parent, "name", v.get("parent_name"))
            put(parent, "cmd_line", v.get("parent_cmd"))
            put(proc, "parent_process", parent)
            put(ev, "process", proc)
            if user:
                ev["actor"] = {"user": {"name": str(user)}}
            if hostname:
                ev["device"] = {"hostname": str(hostname)}

        elif spec.key == "file_activity":
            etext = _text(v, "event")
            hostname = v.get("device_host")
            if re.search(r"renam|move", etext):
                activity_id = 5
            elif re.search(r"creat|new|add", etext):
                activity_id = 1
            elif re.search(r"delet|remov|unlink", etext):
                activity_id = 4
            elif re.search(r"writ|modif|chang|updat|append", etext):
                activity_id = 3
            elif re.search(r"read|open|access", etext):
                activity_id = 2
            elif etext:
                activity_id = 99
            f: dict = {}
            path = v.get("path")
            if path:
                put(f, "path", str(path))
                put(f, "name", re.split(r"[\\/]", str(path))[-1] or None)
            put(ev, "file", f)
            actor: dict = {}
            if user:
                actor["user"] = {"name": str(user)}
            if v.get("process_name"):
                actor["process"] = {"name": str(v["process_name"])}
            put(ev, "actor", actor)
            if hostname:
                ev["device"] = {"hostname": str(hostname)}

        else:  # base_event
            if user:
                ev["actor"] = {"user": {"name": str(user)}}
            if hostname:
                ev["device"] = {"hostname": str(hostname)}

        if hostname and spec.key in ("authentication",) and "device" not in ev:
            ev["device"] = {"hostname": str(hostname)}

        # Cabecera OCSF
        activity_name = spec.activities.get(activity_id, "Other")
        head = {
            "activity_id": activity_id,
            "activity_name": activity_name,
            "category_uid": spec.category_uid,
            "category_name": spec.category_name,
            "class_uid": spec.uid,
            "class_name": spec.name,
            "type_uid": spec.uid * 100 + activity_id,
            "type_name": f"{spec.name}: {activity_name}",
            "severity_id": sev,
            "severity": SEVERITY_NAMES.get(sev, "Other"),
        }
        if t is not None:
            head["time"] = int(t.timestamp() * 1000)
        if status_id is not None:
            head["status_id"] = status_id
        if action_id is not None:
            head["action_id"] = action_id
            head["action"] = ACTION_NAMES.get(action_id, "Other")
        put(head, "message", message and str(message))
        head["metadata"] = {
            "version": self.version,
            "product": {"name": self.source, "vendor_name": VENDOR},
            "log_name": self.source,
        }
        event = {**head, **ev}
        if unmapped:
            event["unmapped"] = unmapped

        cols = {
            "time": t, "class_uid": spec.uid, "class_name": spec.name, "category_uid": spec.category_uid,
            "category_name": spec.category_name, "activity_id": activity_id, "activity_name": activity_name,
            "type_uid": head["type_uid"], "severity_id": sev, "status_id": status_id, "action_id": action_id,
            "message": str(message) if message is not None else None,
            "src_ip": (src or {}).get("ip"), "src_port": (src or {}).get("port"),
            "dst_ip": (dst or {}).get("ip"), "dst_port": (dst or {}).get("port"),
            "protocol_name": proto_name or (str(proto_num) if proto_num is not None else None),
            "user_name": str(user) if user else None,
            "hostname": str(hostname) if hostname else None,
        }
        return cols, event


def to_json(obj: Any) -> str:
    # jsonb rechaza \u0000: red de seguridad por si se coló alguno dentro de listas/valores anidados
    return json.dumps(obj, ensure_ascii=False, separators=(",", ":"), allow_nan=False).replace("\\u0000", "")


def classify_source(source: str, overrides: dict[str, Any] | None = None) -> str:
    """Devuelve la clave de CLASSES o 'context'. `overrides` viene de mappings.yaml."""
    name = source.lower()
    entry = (overrides or {}).get(source) or (overrides or {}).get(name)
    if entry:
        if entry.get("kind") == "context":
            return "context"
        if entry.get("class") in CLASSES:
            return entry["class"]
    for pattern, key in SOURCE_RULES:
        if re.search(pattern, name):
            return key
    return "base_event"
