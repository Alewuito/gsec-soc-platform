import gzip
import json
import csv
from pathlib import Path

wave1_dir = Path("output/waves/wave1")
public_dir = Path("output/public")

print("=== INVESTIGACION DE CMORENOV Y 10.10.250.31 EN OLEADA 1 ===")

# 1. Check user inventory
user_inv = public_dir / "inventory" / "users.csv"
if user_inv.exists():
    with open(user_inv, "rt", encoding="utf-8", errors="ignore") as f:
        reader = csv.DictReader(f)
        for r in reader:
            if r.get("user") == "cmorenov":
                print(f"[INVENTARIO] Usuario: {r}")

# Check turnos
turnos_file = public_dir / "inventory" / "turnos.csv"
if turnos_file.exists():
    with open(turnos_file, "rt", encoding="utf-8", errors="ignore") as f:
        reader = csv.DictReader(f)
        for r in reader:
            if r.get("user") == "cmorenov" and "2026-10-15" in r.get("fecha", ""):
                print(f"[TURNO] cmorenov el 2026-10-15: {r}")

# 2. Check Firewall traffic from 10.10.250.31
fw_file = wave1_dir / "firewall" / "fw_2026-10-15.csv.gz"
if fw_file.exists():
    with gzip.open(fw_file, "rt", encoding="utf-8", errors="ignore") as f:
        reader = csv.DictReader(f)
        fw_matches = [r for r in reader if r.get("src_ip") == "10.10.250.31" or r.get("dst_ip") == "10.10.250.31"]
    print(f"\n[FIREWALL] Flujos de 10.10.250.31: {len(fw_matches)}")
    for r in fw_matches[:15]:
        print(f"  {r.get('ts')} | {r.get('src_ip')}:{r.get('src_port')} -> {r.get('dst_ip')}:{r.get('dst_port')} | Action: {r.get('action')} | App: {r.get('app')} | Rule: {r.get('rule')}")

# 3. Check Proxy traffic for cmorenov or 10.10.250.31
proxy_file = wave1_dir / "proxy" / "proxy_2026-10-15.csv.gz"
if proxy_file.exists():
    with gzip.open(proxy_file, "rt", encoding="utf-8", errors="ignore") as f:
        reader = csv.DictReader(f)
        proxy_matches = [r for r in reader if r.get("user") == "cmorenov" or r.get("client_ip") == "10.10.250.31"]
    print(f"\n[PROXY] Peticiones de cmorenov / 10.10.250.31: {len(proxy_matches)}")
    for r in proxy_matches[:15]:
        print(f"  {r.get('ts')} | {r.get('method')} {r.get('host')}{r.get('path')} | Status: {r.get('status')}")

# 4. Check DNS queries from 10.10.250.31
dns_file = wave1_dir / "dns" / "dns_2026-10-15.jsonl.gz"
if dns_file.exists():
    dns_matches = []
    with gzip.open(dns_file, "rt", encoding="utf-8", errors="ignore") as f:
        for line in f:
            ev = json.loads(line)
            if ev.get("client_ip") == "10.10.250.31":
                dns_matches.append(ev)
    print(f"\n[DNS] Consultas DNS de 10.10.250.31: {len(dns_matches)}")
    for ev in dns_matches[:15]:
        print(f"  {ev.get('ts')} | QName: {ev.get('qname')} | Answers: {ev.get('answers')}")

# 5. Check Winsec / EDR / DB Audit for cmorenov or 10.10.250.31
dbaudit_file = wave1_dir / "dbaudit" / "intel_audit_2026-10-15.csv.gz"
if dbaudit_file.exists():
    with gzip.open(dbaudit_file, "rt", encoding="utf-8", errors="ignore") as f:
        reader = csv.DictReader(f)
        db_matches = [r for r in reader if r.get("db_user") == "cmorenov" or r.get("client_ip") == "10.10.250.31"]
    print(f"\n[DBAUDIT] Consultas DB de cmorenov / 10.10.250.31: {len(db_matches)}")
    for r in db_matches[:10]:
        print(f"  {r.get('ts')} | Query: {r.get('statement')}")
