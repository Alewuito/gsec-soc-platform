import gzip, json, csv

print("=== SEARCHING FOR pg_dump, fcastillom, AND DATABASE DUMPING ===")

# 1. EDR for pg_dump or fcastillom
with gzip.open('output/waves/wave2/edr/edr_2026-10-15.jsonl.gz', 'rt', encoding='utf-8') as f:
    for line in f:
        d = json.loads(line)
        cmd = str(d.get('cmdline') or '').lower()
        img = str(d.get('image') or '').lower()
        usr = str(d.get('user') or '').lower()
        fpath = str(d.get('file_path') or '').lower()
        if 'pg_dump' in cmd or 'pg_dump' in img or 'fcastillom' in usr or '52681ef8' in fpath:
            print(f"EDR: [{d.get('ts')}] Host: {d.get('host')} | User: {d.get('user')} | Ev: {d.get('event')} | Img: {d.get('image')} | Cmd: {d.get('cmdline')} | Path: {d.get('file_path')} | Dst: {d.get('dst_ip')}:{d.get('dst_port')}")

# 2. WinSec for fcastillom
with gzip.open('output/waves/wave2/winsec/winsec_2026-10-15.jsonl.gz', 'rt', encoding='utf-8') as f:
    for line in f:
        d = json.loads(line)
        if 'fcastillom' in str(d):
            print(f"WINSEC: [{d.get('ts')}] Host: {d.get('host')} | EID: {d.get('event_id')} | User: {d.get('target_user')} | Src: {d.get('ip')}")

# 3. Badges for fcastillom
with gzip.open('output/waves/wave2/badges/accesos_fisicos.csv.gz', 'rt', encoding='utf-8') as f:
    for r in csv.DictReader(f):
        if 'fcastillom' in str(r) or 'castillo' in str(r).lower():
            print("BADGE:", r)

# 4. VPN for fcastillom
with gzip.open('output/waves/wave2/vpn/vpn_events.csv.gz', 'rt', encoding='utf-8') as f:
    for r in csv.DictReader(f):
        if 'fcastillom' in str(r):
            print("VPN:", r)
