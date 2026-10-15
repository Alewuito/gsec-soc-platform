import gzip
import json
import csv
from pathlib import Path

def inspect_targeted():
    print("=== 1. VPN EVENTS (ALL) ===")
    with gzip.open("output/waves/wave2/vpn/vpn_events.csv.gz", "rt", encoding="utf-8") as f:
        for r in csv.DictReader(f):
            print(r)

    print("\n=== 2. DBAUDIT EVENTS (ALL) ===")
    with gzip.open("output/waves/wave2/dbaudit/intel_audit_2026-10-15.csv.gz", "rt", encoding="utf-8") as f:
        for r in csv.DictReader(f):
            print(r)

    print("\n=== 3. BADGES EVENTS (ALL) ===")
    with gzip.open("output/waves/wave2/badges/accesos_fisicos.csv.gz", "rt", encoding="utf-8") as f:
        for r in csv.DictReader(f):
            # show only non-standard or all
            print(r)

    print("\n=== 4. WINSEC SPECIAL (EID 4720, 4732, 4698, 7045, 4625) ===")
    with gzip.open("output/waves/wave2/winsec/winsec_2026-10-15.jsonl.gz", "rt", encoding="utf-8") as f:
        for line in f:
            d = json.loads(line)
            eid = d.get("event_id")
            if eid in [4720, 4732, 4698, 7045, 4625, 4672]:
                print(f"[{d.get('ts')}] EID {eid} on {d.get('host')}: {d}")

    print("\n=== 5. EDR CRITICAL ACTIONS ===")
    with gzip.open("output/waves/wave2/edr/edr_2026-10-15.jsonl.gz", "rt", encoding="utf-8") as f:
        for line in f:
            d = json.loads(line)
            act = d.get("action")
            proc = d.get("process_name", "")
            cmd = d.get("command_line", "")
            if act in ["process_create", "file_create", "registry_set", "network_connection"]:
                # filter out benign
                if any(x in cmd.lower() for x in ["svchost_upd", "svc_update", "powershell", "cmd.exe", "schtasks", "net.exe", "whoami", "curl", "certutil", "vssadmin", "7z", "tar", "put"]):
                    print(f"[{d.get('ts')}] {d.get('host')} | User: {d.get('user')} | Proc: {proc} | Cmd: {cmd}")

    print("\n=== 6. PROXY HIGH VOLUME OR SPECIAL ===")
    with gzip.open("output/waves/wave2/proxy/proxy_2026-10-15.csv.gz", "rt", encoding="utf-8") as f:
        for r in csv.DictReader(f):
            bytes_out = int(r.get("bytes_out") or 0)
            url = r.get("url", "")
            method = r.get("method", "")
            if bytes_out > 50000 or method in ["POST", "PUT", "CONNECT"]:
                print(f"[{r.get('ts')}] {r.get('client_ip')} ({r.get('user')}) -> {method} {url} ({bytes_out} bytes)")

    print("\n=== 7. SANDBOX DETONATIONS ===")
    with gzip.open("output/waves/wave2/sandbox/detonations_2026-10-15.jsonl.gz", "rt", encoding="utf-8") as f:
        for line in f:
            d = json.loads(line)
            print(f"[{d.get('ts')}] Sandbox: {d.get('sha256')} | Family: {d.get('family')} | Verdict: {d.get('verdict')} | Score: {d.get('score')} | Path: {d.get('file_path')}")

if __name__ == "__main__":
    inspect_targeted()
