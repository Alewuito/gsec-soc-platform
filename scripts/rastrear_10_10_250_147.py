import gzip, csv, json

def trace_intrusion():
    print("=== TRAZANDO ACTIVIDAD DE 10.10.250.147 (INTRUSIÓN RUSA bmuniz) ===")

    # 1. Firewall
    print("\n--- 1. FIREWALL TRAFFIC ---")
    with gzip.open('output/waves/wave2/firewall/fw_2026-10-15.csv.gz', 'rt', encoding='utf-8') as f:
        for r in csv.DictReader(f):
            if r.get('src_ip') == '10.10.250.147' or r.get('dst_ip') == '10.10.250.147':
                print(f"[{r.get('ts')}] {r.get('src_ip')}:{r.get('src_port')} -> {r.get('dst_ip')}:{r.get('dst_port')} ({r.get('proto')}/{r.get('app')}) Action: {r.get('action')} Bytes: {r.get('bytes_sent')}/{r.get('bytes_recv')}")

    # 2. Proxy
    print("\n--- 2. PROXY TRAFFIC ---")
    with gzip.open('output/waves/wave2/proxy/proxy_2026-10-15.csv.gz', 'rt', encoding='utf-8') as f:
        for r in csv.DictReader(f):
            if r.get('client_ip') == '10.10.250.147':
                print(r)

    # 3. WinSec where target user or ip is related
    print("\n--- 3. WINSEC EVENTS FOR 10.10.250.147 ---")
    with gzip.open('output/waves/wave2/winsec/winsec_2026-10-15.jsonl.gz', 'rt', encoding='utf-8') as f:
        for line in f:
            d = json.loads(line)
            if '10.10.250.147' in str(d):
                print(d)

if __name__ == "__main__":
    trace_intrusion()
