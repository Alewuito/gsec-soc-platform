import gzip
import json
import csv
from pathlib import Path

wave1_dir = Path("output/waves/wave1")
public_dir = Path("output/public")

print("=== INVESTIGACION DE 10.10.22.31 Y SERVIDORES VINCULADOS ===")

# 1. Identify 10.10.22.31 from hosts.csv
hosts_file = public_dir / "inventory" / "hosts.csv"
target_hostname = None
if hosts_file.exists():
    with open(hosts_file, "rt", encoding="utf-8", errors="ignore") as f:
        reader = csv.DictReader(f)
        for r in reader:
            if r.get("ip") == "10.10.22.31":
                target_hostname = r.get("host")
                print(f"[HOST INVENTARIO] IP 10.10.22.31 -> {r}")

# 2. Check Winsec on target_hostname and 10.10.22.31
winsec_file = wave1_dir / "winsec" / "winsec_2026-10-15.jsonl.gz"
if winsec_file.exists():
    winsec_hits = []
    with gzip.open(winsec_file, "rt", encoding="utf-8", errors="ignore") as f:
        for line in f:
            ev = json.loads(line)
            if ev.get("host") == target_hostname or ev.get("src_ip") == "10.10.250.31" or ev.get("target_user") == "cmorenov":
                winsec_hits.append(ev)
    print(f"\n[WINSEC] Eventos encontrados para {target_hostname} / cmorenov / 10.10.250.31: {len(winsec_hits)}")
    for ev in winsec_hits[:20]:
        print(f"  {ev.get('ts')} | Host: {ev.get('host')} | EventID: {ev.get('event_id')} | User: {ev.get('target_user')} | LogonType: {ev.get('logon_type')} | Src: {ev.get('src_ip')}")

# 3. Check EDR on target_hostname
edr_file = wave1_dir / "edr" / "edr_2026-10-15.jsonl.gz"
if edr_file.exists():
    edr_hits = []
    with gzip.open(edr_file, "rt", encoding="utf-8", errors="ignore") as f:
        for line in f:
            ev = json.loads(line)
            if ev.get("host") == target_hostname or ev.get("user") == "cmorenov":
                edr_hits.append(ev)
    print(f"\n[EDR] Eventos en {target_hostname} o por cmorenov: {len(edr_hits)}")
    for ev in edr_hits[:20]:
        print(f"  {ev.get('ts')} | User: {ev.get('user')} @ {ev.get('host')} | Event: {ev.get('event')} | Image: {ev.get('image')} | Cmd: {ev.get('cmdline')}")

# 4. Check if there are tickets or incidents regarding cmorenov or travel
tickets_file = public_dir / "extras" / "tickets.csv"
if tickets_file.exists():
    with open(tickets_file, "rt", encoding="utf-8", errors="ignore") as f:
        reader = csv.DictReader(f)
        for r in reader:
            if "cmorenov" in str(r).lower() or "ucrania" in str(r).lower() or "viaje" in str(r).lower() or "15/10" in str(r).lower():
                print(f"[TICKET] {r}")
