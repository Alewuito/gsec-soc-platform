import gzip
import json
import csv
from pathlib import Path

wave1_dir = Path("output/waves/wave1")

print("======================================================================")
print("[*] ANALISIS FORENSE COMPLETO DE OLEADA 1 (output/waves/wave1)")
print("======================================================================")

# 1. EDR Inspection
edr_file = wave1_dir / "edr" / "edr_2026-10-15.jsonl.gz"
suspicious_edr = []
if edr_file.exists():
    with gzip.open(edr_file, "rt", encoding="utf-8", errors="ignore") as f:
        for line in f:
            if not line.strip():
                continue
            ev = json.loads(line)
            cmd = (ev.get("cmdline") or "").lower()
            img = (ev.get("image") or "").lower()
            details = (ev.get("details") or "").lower()
            
            # Watch out for LOLBAS, PowerShell, unsigned binaries, abnormal executions
            is_susp = any(k in cmd or k in img for k in [
                "powershell", "rundll32", "certutil", "bitsadmin", "wscript", "cscript", 
                "mimikatz", "malaka", "psexec", "whoami", "vssadmin", "schtasks",
                "net user", "reg add", ".vbs", ".hta", "cve-"
            ]) or ev.get("signed") is False or ev.get("integrity") == "untrusted"
            
            if is_susp:
                suspicious_edr.append(ev)

print(f"\n[EDR] Eventos sospechosos detectados: {len(suspicious_edr)}")
for ev in suspicious_edr[:15]:
    print(f"  {ev.get('ts')} | {ev.get('user')} @ {ev.get('host')} | Event: {ev.get('event')} | Image: {ev.get('image')} | Cmd: {ev.get('cmdline')}")

# 2. Proxy Web Inspection
proxy_file = wave1_dir / "proxy" / "proxy_2026-10-15.csv.gz"
suspicious_proxy = []
if proxy_file.exists():
    with gzip.open(proxy_file, "rt", encoding="utf-8", errors="ignore") as f:
        reader = csv.DictReader(f)
        for r in reader:
            host = (r.get("host") or "").lower()
            path = (r.get("path") or "").lower()
            method = r.get("method")
            status = r.get("status")
            
            # Watch out for suspicious extensions, PUT exfil, C2 beacons, external domains
            if any(k in host or k in path for k in [
                ".zip", ".rar", ".7z", ".exe", ".dll", ".ps1", "telemetry-sync", "cloudbox", 
                "pastebin", "raw.github", "ngrok", "transfer.sh", "webhook"
            ]) or method in ["PUT", "PATCH"] or (int(r.get("bytes_out", 0) or 0) > 1000000):
                suspicious_proxy.append(r)

print(f"\n[PROXY] Peticiones web sospechosas detectadas: {len(suspicious_proxy)}")
for r in suspicious_proxy[:15]:
    print(f"  {r.get('ts')} | User: {r.get('user')} | IP: {r.get('client_ip')} | {r.get('method')} {r.get('host')}{r.get('path')} | Status: {r.get('status')} | Out: {r.get('bytes_out')} B")

# 3. Email Gateway Inspection
email_file = wave1_dir / "email" / "gateway_events.csv.gz"
suspicious_email = []
if email_file.exists():
    with gzip.open(email_file, "rt", encoding="utf-8", errors="ignore") as f:
        reader = csv.DictReader(f)
        for r in reader:
            verdict = r.get("verdict")
            subject = (r.get("subject") or "").lower()
            attach = r.get("attachments") or ""
            if verdict in ["malware", "quarantine"] or attach or any(k in subject for k in ["urgente", "factura", "premio", "cuenta", "cve"]):
                suspicious_email.append(r)

print(f"\n[EMAIL] Correos notables / sospechosos: {len(suspicious_email)}")
for r in suspicious_email[:15]:
    print(f"  {r.get('ts')} | From: {r.get('from')} -> To: {r.get('to')} | Verdict: {r.get('verdict')} | Attach: {r.get('attachments')} | Subj: {r.get('subject')}")

# 4. Windows Security (winsec)
winsec_file = wave1_dir / "winsec" / "winsec_2026-10-15.jsonl.gz"
suspicious_winsec = []
if winsec_file.exists():
    with gzip.open(winsec_file, "rt", encoding="utf-8", errors="ignore") as f:
        for line in f:
            if not line.strip():
                continue
            ev = json.loads(line)
            eid = ev.get("event_id")
            if eid in [7045, 4672, 4720, 4728, 4732] or (eid == 4625 and ev.get("status") == "0xC000006A"):
                suspicious_winsec.append(ev)

print(f"\n[WINSEC] Eventos criticos (Servicios instalados, elevacion, logins fallidos): {len(suspicious_winsec)}")
for ev in suspicious_winsec[:15]:
    print(f"  {ev.get('ts')} | EventID: {ev.get('event_id')} | Host: {ev.get('host')} | User: {ev.get('target_user') or ev.get('subject_user')} | Service/Task: {ev.get('service_name') or ev.get('task_name')}")

# 5. DB Audit Inspection
dbaudit_file = wave1_dir / "dbaudit" / "intel_audit_2026-10-15.csv.gz"
suspicious_db = []
if dbaudit_file.exists():
    with gzip.open(dbaudit_file, "rt", encoding="utf-8", errors="ignore") as f:
        reader = csv.DictReader(f)
        for r in reader:
            stmt = (r.get("statement") or "").lower()
            user = r.get("db_user")
            rows = int(r.get("rows", 0) or 0)
            if rows > 1000 or "case_intel" in stmt or "personas_objetivo" in stmt or "unauthorized" in stmt:
                suspicious_db.append(r)

print(f"\n[DBAUDIT] Consultas masivas o anómalas: {len(suspicious_db)}")
for r in suspicious_db[:10]:
    print(f"  {r.get('ts')} | User: {r.get('db_user')} | Host: {r.get('client_host')} ({r.get('client_ip')}) | Rows: {r.get('rows')} | Stmt: {r.get('statement')[:100]}")

# 6. Detonations in Sandbox
sbx_file = wave1_dir / "sandbox" / "detonations_2026-10-15.jsonl.gz"
suspicious_sbx = []
if sbx_file.exists():
    with gzip.open(sbx_file, "rt", encoding="utf-8", errors="ignore") as f:
        for line in f:
            if not line.strip():
                continue
            ev = json.loads(line)
            verdict = ev.get("verdict")
            if verdict == "MALICIOUS" or (ev.get("score") and ev.get("score") > 70):
                suspicious_sbx.append(ev)

print(f"\n[SANDBOX] Muestras detonadas con veredicto MALICIOUS: {len(suspicious_sbx)}")
for ev in suspicious_sbx[:10]:
    print(f"  {ev.get('ts')} | Sample: {ev.get('sample_name')} | Score: {ev.get('score')} | Family: {ev.get('family')} | SHA: {ev.get('sample_sha256')}")
