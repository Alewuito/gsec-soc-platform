import gzip
import json
import csv
from pathlib import Path

wave1_dir = Path("output/waves/wave1")

print("=== CORRELACION CON EL INCIDENTE BASE ===")

# Base indicators
known_users = ["lgarcia", "adm_lab", "svc_intel_backup", "pnavarrol"]
known_hosts = ["ws-mal-017", "srv-files-01", "db-intel-01", "ws-int-044"]
known_iocs = ["194.26.29.112", "203.0.113.60", "203.0.113.88", "telemetry-sync", "cloudbox", "malaka"]

# 1. Check EDR for known users/hosts/iocs
print("\n--- EDR: Actividad de usuarios/hosts del incidente ---")
with gzip.open(wave1_dir / "edr" / "edr_2026-10-15.jsonl.gz", "rt", encoding="utf-8", errors="ignore") as f:
    matches = []
    for line in f:
        ev = json.loads(line)
        u = ev.get("user")
        h = ev.get("host")
        if u in known_users or h in known_hosts or any(k in str(ev).lower() for k in known_iocs):
            matches.append(ev)
    print(f"Total eventos encontrados en EDR con entidades clave: {len(matches)}")
    for ev in matches[:10]:
        print(f"  {ev.get('ts')} | {ev.get('user')} @ {ev.get('host')} | Event: {ev.get('event')} | Cmd: {ev.get('cmdline')}")

# 2. Check Proxy for known users/hosts/iocs
print("\n--- PROXY: Actividad de usuarios/hosts del incidente ---")
with gzip.open(wave1_dir / "proxy" / "proxy_2026-10-15.csv.gz", "rt", encoding="utf-8", errors="ignore") as f:
    reader = csv.DictReader(f)
    matches_proxy = []
    for r in reader:
        u = r.get("user")
        h = r.get("host")
        if u in known_users or any(k in str(r).lower() for k in known_iocs):
            matches_proxy.append(r)
    print(f"Total eventos encontrados en PROXY con entidades clave: {len(matches_proxy)}")
    for r in matches_proxy[:10]:
        print(f"  {r.get('ts')} | User: {r.get('user')} | Host: {r.get('host')} | Path: {r.get('path')}")

# 3. Check VPN for known users
print("\n--- VPN: Conexiones de usuarios clave ---")
with gzip.open(wave1_dir / "vpn" / "vpn_events.csv.gz", "rt", encoding="utf-8", errors="ignore") as f:
    reader = csv.DictReader(f)
    for r in reader:
        if r.get("user") in known_users or r.get("result") == "failure":
            print(f"  {r.get('ts')} | User: {r.get('user')} | Event: {r.get('event')} | Result: {r.get('result')} | Reason: {r.get('reason')}")

# 4. Check Badges for known users
print("\n--- BADGES: Accesos fisicos de usuarios clave ---")
with gzip.open(wave1_dir / "badges" / "accesos_fisicos.csv.gz", "rt", encoding="utf-8", errors="ignore") as f:
    reader = csv.DictReader(f)
    for r in reader:
        if r.get("user") in known_users or r.get("result") != "granted":
            print(f"  {r.get('ts_local')} | User: {r.get('user')} | Door: {r.get('door_name')} | Result: {r.get('result')}")

# 5. Check Firewall for any drops or unusual ports
print("\n--- FIREWALL: Trafico bloqueado / reglas de denegacion ---")
with gzip.open(wave1_dir / "firewall" / "fw_2026-10-15.csv.gz", "rt", encoding="utf-8", errors="ignore") as f:
    reader = csv.DictReader(f)
    denied = []
    for r in reader:
        if r.get("action") == "deny":
            denied.append(r)
    print(f"Total flujos denegados en firewall en oleada 1: {len(denied)}")
    for r in denied[:10]:
        print(f"  {r.get('ts')} | {r.get('src_ip')}:{r.get('src_port')} -> {r.get('dst_ip')}:{r.get('dst_port')} | Rule: {r.get('rule')}")
