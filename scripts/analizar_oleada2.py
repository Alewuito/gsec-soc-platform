import gzip
import json
import csv
from pathlib import Path

def analyze_wave2():
    print("=" * 70)
    print("ANALISIS FORENSE DE OLEADA 2 (2026-10-15)")
    print("=" * 70)

    # 1. VPN
    vpn_p = Path("output/waves/wave2/vpn/vpn_events.csv.gz")
    if vpn_p.exists():
        print("\n--- 1. VPN EVENTS ---")
        with gzip.open(vpn_p, "rt", encoding="utf-8") as f:
            for r in csv.DictReader(f):
                print(r)

    # 2. Badges
    badges_p = Path("output/waves/wave2/badges/accesos_fisicos.csv.gz")
    if badges_p.exists():
        print("\n--- 2. BADGES EVENTS ---")
        with gzip.open(badges_p, "rt", encoding="utf-8") as f:
            for r in csv.DictReader(f):
                print(r)

    # 3. DB Audit
    db_p = Path("output/waves/wave2/dbaudit/intel_audit_2026-10-15.csv.gz")
    if db_p.exists():
        print("\n--- 3. DBAUDIT EVENTS ---")
        with gzip.open(db_p, "rt", encoding="utf-8") as f:
            for r in csv.DictReader(f):
                print(r)

    # 4. EDR Suspicious
    edr_p = Path("output/waves/wave2/edr/edr_2026-10-15.jsonl.gz")
    if edr_p.exists():
        print("\n--- 4. EDR SUSPICIOUS PROCESSES / COMMANDS ---")
        count = 0
        with gzip.open(edr_p, "rt", encoding="utf-8") as f:
            for line in f:
                d = json.loads(line)
                cmd = (d.get("process_command_line") or d.get("command_line") or "").lower()
                act = (d.get("action") or "").lower()
                parent = (d.get("parent_process_name") or "").lower()
                proc = (d.get("process_name") or "").lower()
                
                # Filter noise
                suspicious_terms = ["powershell", "cmd.exe", "net.exe", "schtasks", "svchost", "certutil", 
                                    "vssadmin", "wmic", "rundll32", "reg.exe", "whoami", "curl", "wget", "tar", 
                                    "7z", "zip", "put", "exfil", "encrypt", "locker", "ransom", "intel", "adm_"]
                if any(t in cmd for t in suspicious_terms) or any(t in proc for t in suspicious_terms) or act in ["file_create", "process_create"]:
                    # print only if not typical noise
                    if not ("git" in cmd or "code" in cmd or "conhost" in cmd):
                        print(f"[{d.get('timestamp')}] Host: {d.get('host')} | User: {d.get('user')} | Action: {d.get('action')} | Proc: {d.get('process_name')} | Cmd: {d.get('process_command_line')}")
                        count += 1
                        if count > 40:
                            print("... (mas de 40 eventos EDR sospechosos)")
                            break

    # 5. Proxy Suspicious
    proxy_p = Path("output/waves/wave2/proxy/proxy_2026-10-15.csv.gz")
    if proxy_p.exists():
        print("\n--- 5. PROXY SUSPICIOUS REQUESTS ---")
        with gzip.open(proxy_p, "rt", encoding="utf-8") as f:
            for r in csv.DictReader(f):
                url = (r.get("url") or "").lower()
                bytes_out = int(r.get("bytes_out") or r.get("bytes_sent") or 0)
                if bytes_out > 100000 or any(x in url for x in ["api", "telemetry", "sync", "upload", "s3", "put", "share", "drop"]):
                    print(f"[{r.get('timestamp')}] Client: {r.get('client_ip')} ({r.get('user')}) -> Method: {r.get('method')} | URL: {r.get('url')} | BytesOut: {bytes_out} | Status: {r.get('status')}")

    # 6. Firewall Suspicious
    fw_p = Path("output/waves/wave2/firewall/fw_2026-10-15.csv.gz")
    if fw_p.exists():
        print("\n--- 6. FIREWALL SUSPICIOUS (Outbound or Internal Cross-Subnet) ---")
        with gzip.open(fw_p, "rt", encoding="utf-8") as f:
            for r in csv.DictReader(f):
                dst_port = int(r.get("dst_port") or 0)
                bytes_out = int(r.get("bytes") or 0)
                action = r.get("action")
                if (dst_port in [3389, 445, 135, 22, 4444, 8080, 8443] or bytes_out > 1000000) and action == "ALLOW":
                    print(f"[{r.get('timestamp')}] {r.get('src_ip')}:{r.get('src_port')} -> {r.get('dst_ip')}:{r.get('dst_port')} ({action}, {bytes_out} bytes)")

    # 7. WinSec Suspicious
    win_p = Path("output/waves/wave2/winsec/winsec_2026-10-15.jsonl.gz")
    if win_p.exists():
        print("\n--- 7. WINSEC CRITICAL EVENTS ---")
        with gzip.open(win_p, "rt", encoding="utf-8") as f:
            for line in f:
                d = json.loads(line)
                eid = d.get("event_id") or d.get("EventID")
                if eid in [4624, 4625, 4672, 4698, 4720, 4732, 7045]:
                    logon_type = d.get("logon_type")
                    user = d.get("user") or d.get("TargetUserName")
                    if eid != 4624 or logon_type in [10, 3, 2] and user not in ["SYSTEM", "LOCAL SERVICE", "NETWORK SERVICE"]:
                        print(f"[{d.get('timestamp')}] WinSec EID {eid} | Host: {d.get('host')} | User: {user} | Details: {str(d)[:160]}")

if __name__ == "__main__":
    analyze_wave2()
