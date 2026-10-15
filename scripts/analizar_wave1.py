import gzip
import json
import csv
from pathlib import Path

wave1_dir = Path("output/waves/wave1")

print("=== ANALISIS FORENSE REAL DE OLEADA 1 (2026-10-15) ===")

# 1. EDR analysis
edr_file = wave1_dir / "edr" / "edr_2026-10-15.jsonl.gz"
if edr_file.exists():
    print("\n--- [EDR] Buscando procesos anomalos / PowerShell / Rundll32 / LNK / etc ---")
    edr_events = []
    with gzip.open(edr_file, "rt", encoding="utf-8", errors="ignore") as f:
        for line in f:
            if not line.strip():
                continue
            ev = json.loads(line)
            # Check suspicious actions or process executions
            action = ev.get("action", "") or ev.get("event_type", "")
            proc = ev.get("process_name", "") or ev.get("image", "") or ev.get("command_line", "")
            suspicious = any(k in str(ev).lower() for k in ["powershell", "rundll32", "mimikatz", "malaka", "cve", "cmd.exe", "whoami", "net.exe", "vssadmin", "certutil", "bitsadmin", "wscript", "cscript"])
            if suspicious:
                edr_events.append(ev)
    print(f"Total eventos EDR sospechosos encontrados: {len(edr_events)}")
    for ev in edr_events[:15]:
        print(f"  [{ev.get('timestamp')}] User: {ev.get('user')} | Host: {ev.get('host')} | Action: {ev.get('action')} | Cmd: {ev.get('command_line') or ev.get('process_name')}")

# 2. Email gateway and EMLs
email_file = wave1_dir / "email" / "gateway_events.csv.gz"
if email_file.exists():
    print("\n--- [EMAIL] Analizando correos entrantes / salientes / adjuntos ---")
    with gzip.open(email_file, "rt", encoding="utf-8", errors="ignore") as f:
        reader = csv.DictReader(f)
        emails = list(reader)
        print(f"Total emails en oleada 1: {len(emails)}")
        for em in emails:
            # Check for attachments, quarantine or suspicious verdicts
            if em.get("verdict") != "CLEAN" or "mal" in str(em).lower() or ".zip" in str(em).lower() or ".lnk" in str(em).lower() or ".exe" in str(em).lower():
                print(f"  [{em.get('timestamp')}] From: {em.get('sender')} -> To: {em.get('recipient')} | Subject: {em.get('subject')} | Verdict: {em.get('verdict')} | Attach: {em.get('attachment_name')}")

# 3. Proxy web
proxy_file = wave1_dir / "proxy" / "proxy_2026-10-15.csv.gz"
if proxy_file.exists():
    print("\n--- [PROXY] Analizando conexiones web / dominios externos ---")
    suspicious_proxy = []
    with gzip.open(proxy_file, "rt", encoding="utf-8", errors="ignore") as f:
        reader = csv.DictReader(f)
        for row in reader:
            url = row.get("url", "") or row.get("uri", "") or row.get("domain", "") or row.get("host", "")
            # check non-standard, zip, dll, exe, put, or anomalous
            if any(k in url.lower() for k in [".zip", ".dll", ".exe", "telemetry-sync", "cloudbox", "upload", "put", "malaka"]):
                suspicious_proxy.append(row)
    print(f"Total peticiones proxy sospechosas: {len(suspicious_proxy)}")
    for r in suspicious_proxy[:10]:
        print(f"  [{r.get('timestamp')}] Host: {r.get('src_ip') or r.get('host')} | Method: {r.get('method')} | URL: {r.get('url')} | Status: {r.get('status')}")

# 4. Windows Security (winsec)
winsec_file = wave1_dir / "winsec" / "winsec_2026-10-15.jsonl.gz"
if winsec_file.exists():
    print("\n--- [WINSEC] Eventos de seguridad Windows (4624, 7045, etc) ---")
    winsec_events = []
    with gzip.open(winsec_file, "rt", encoding="utf-8", errors="ignore") as f:
        for line in f:
            if not line.strip():
                continue
            ev = json.loads(line)
            eid = str(ev.get("event_id", ""))
            if eid in ["7045", "4625", "4672", "4720", "4728", "4732"]:
                winsec_events.append(ev)
    print(f"Total eventos winsec notables: {len(winsec_events)}")
    for ev in winsec_events[:10]:
        print(f"  [{ev.get('timestamp')}] ID: {ev.get('event_id')} | User: {ev.get('user') or ev.get('target_user')} | Host: {ev.get('host')} | Msg: {ev.get('message') or ev.get('service_name')}")

# 5. DB Audit
dbaudit_file = wave1_dir / "dbaudit" / "intel_audit_2026-10-15.csv.gz"
if dbaudit_file.exists():
    print("\n--- [DBAUDIT] Consultas a la base de datos intel ---")
    with gzip.open(dbaudit_file, "rt", encoding="utf-8", errors="ignore") as f:
        reader = csv.DictReader(f)
        db_rows = list(reader)
        print(f"Total consultas BD en oleada 1: {len(db_rows)}")
        for r in db_rows[:5]:
            print(f"  [{r.get('timestamp')}] User: {r.get('user_name')} | Query: {r.get('query')[:100] if r.get('query') else ''}")
