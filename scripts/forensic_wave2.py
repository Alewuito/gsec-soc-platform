import gzip, json, csv
from collections import Counter

def forensic_investigation():
    print("==================================================")
    print("DETALLADA INVESTIGACIÓN DE OLEADA 2 (08:00 - 14:00 UTC)")
    print("==================================================")

    # 1. VPN Intrusions
    print("\n--- 1. VPN Suspicious Logins ---")
    with gzip.open('output/waves/wave2/vpn/vpn_events.csv.gz', 'rt', encoding='utf-8') as f:
        for r in csv.DictReader(f):
            if r.get('event') == 'session_start':
                country = r.get('src_country')
                if country not in ['ES', 'FR', 'DE', 'GB', 'PT']:
                    print("SUSPICIOUS VPN SESSION START:", r)
            elif r.get('event') == 'auth_failure':
                if r.get('user') in ['backup', 'sysadmin', 'root', 'soporte', 'oracle', 'admin']:
                    pass # brute force noise

    # 2. DBAudit TLP:RED or Unassigned Access
    print("\n--- 2. DBAUDIT Suspicious or Large Queries ---")
    with gzip.open('output/waves/wave2/dbaudit/intel_audit_2026-10-15.csv.gz', 'rt', encoding='utf-8') as f:
        for r in csv.DictReader(f):
            stmt = r.get('statement', '')
            user = r.get('db_user', '')
            host = r.get('client_host', '')
            rows = int(r.get('rows') or 0)
            if 'TLP:RED' in stmt or 'cases' in stmt.lower() or rows > 50 or user in ['postgres', 'backup', 'svc_intel_backup']:
                if not (user == 'intel_app' and rows < 50):
                    print(f"[{r.get('ts')}] User: {user} ({host}) | Cmd: {r.get('command')} | Rows: {rows} | SQL: {stmt[:120]}")

    # 3. EDR Backdoors, Persistence, Executables
    print("\n--- 3. EDR Backdoor & Persistence Findings ---")
    with gzip.open('output/waves/wave2/edr/edr_2026-10-15.jsonl.gz', 'rt', encoding='utf-8') as f:
        for line in f:
            d = json.loads(line)
            cmd = (d.get('process_command_line') or d.get('command_line') or '').lower()
            act = (d.get('action') or '').lower()
            proc = (d.get('process_name') or '').lower()
            fpath = (d.get('file_path') or '').lower()
            
            # Check for dropped files, schtasks, service install, net user, powershell
            if any(k in cmd for k in ['schtasks', 'net user', 'reg add', 'sc create', 'vssadmin', 'certutil', 'svchost_upd', 'wupdsvc', 'curl', 'powershell -e', 'downloadstring']) or \
               any(k in fpath for k in ['svchost_upd', '.exe', '.dll', '.ps1', '.bat']) and act in ['file_create', 'file_write']:
                if 'system32' not in fpath or 'svchost_upd' in fpath:
                    print(f"[{d.get('ts')}] Host: {d.get('host')} | User: {d.get('user')} | Action: {act} | Proc: {d.get('process_name')} | Path/Cmd: {fpath or cmd}")

    # 4. Proxy Outbound C2 / Exfiltration
    print("\n--- 4. PROXY Large Outbound or C2 ---")
    with gzip.open('output/waves/wave2/proxy/proxy_2026-10-15.csv.gz', 'rt', encoding='utf-8') as f:
        for r in csv.DictReader(f):
            bytes_out = int(r.get('bytes_out') or r.get('bytes_sent') or 0)
            url = r.get('url', '')
            status = r.get('status')
            if bytes_out > 500000 or any(k in url for k in ['exfil', 'paste', 'sync', 'telemetry', 'upload', 's3', 'api/v2']):
                print(f"[{r.get('ts')}] {r.get('client_ip')} ({r.get('user')}) -> {r.get('method')} {url[:100]} | Out: {bytes_out} bytes | Status: {status}")

    # 5. Email Malicious / Inbound Phishing in Wave 2
    print("\n--- 5. EMAIL GATEWAY EVENTS ---")
    with gzip.open('output/waves/wave2/email/gateway_events.csv.gz', 'rt', encoding='utf-8') as f:
        for r in csv.DictReader(f):
            subj = r.get('subject', '')
            action = r.get('action', '')
            sender = r.get('sender', '')
            rcpt = r.get('recipient', '')
            score = float(r.get('spam_score') or 0)
            if action in ['quarantine', 'drop', 'reject'] or score > 5.0 or 'poc' in subj.lower() or 'cve' in subj.lower():
                print(f"[{r.get('ts')}] From: {sender} -> To: {rcpt} | Subj: {subj} | Act: {action} | Score: {score}")

if __name__ == "__main__":
    forensic_investigation()
