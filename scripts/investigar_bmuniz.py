import gzip, json, csv

print("=== SEARCHING FOR bmuniz AND 10.10.250.147 ===")

# 1. VPN
with gzip.open('output/waves/wave2/vpn/vpn_events.csv.gz', 'rt', encoding='utf-8') as f:
    for r in csv.DictReader(f):
        if r.get('user') == 'bmuniz' or '10.10.250.147' in str(r) or '198.19.107.57' in str(r):
            print("VPN:", r)

# 2. Badges for bmuniz
with gzip.open('output/waves/wave2/badges/accesos_fisicos.csv.gz', 'rt', encoding='utf-8') as f:
    for r in csv.DictReader(f):
        if 'bmuniz' in str(r) or 'muniz' in str(r).lower():
            print("BADGE:", r)

# 3. Firewall for 10.10.250.147
with gzip.open('output/waves/wave2/firewall/fw_2026-10-15.csv.gz', 'rt', encoding='utf-8') as f:
    for r in csv.DictReader(f):
        if '10.10.250.147' in str(r):
            print("FW:", r)

# 4. EDR for bmuniz or 10.10.250.147
with gzip.open('output/waves/wave2/edr/edr_2026-10-15.jsonl.gz', 'rt', encoding='utf-8') as f:
    for line in f:
        d = json.loads(line)
        if d.get('user') == 'bmuniz' or '10.10.250.147' in str(d):
            print("EDR:", d.get('ts'), d.get('host'), d.get('user'), d.get('action'), d.get('process_name'), d.get('command_line'))

# 5. WinSec for bmuniz or 10.10.250.147
with gzip.open('output/waves/wave2/winsec/winsec_2026-10-15.jsonl.gz', 'rt', encoding='utf-8') as f:
    for line in f:
        d = json.loads(line)
        if 'bmuniz' in str(d) or '10.10.250.147' in str(d):
            print("WINSEC:", d.get('ts'), d.get('host'), d.get('event_id'), d.get('target_user'), d.get('src_ip') or d.get('ip'))
