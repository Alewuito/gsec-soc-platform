import gzip, json

def full_pgdump_audit():
    print("=== AUDITORIA COMPLETA DE DUMPS Y EXFILTRACIÓN EN OLEADA 2 ===")
    dumps = []
    with gzip.open('output/waves/wave2/edr/edr_2026-10-15.jsonl.gz', 'rt', encoding='utf-8') as f:
        for line in f:
            d = json.loads(line)
            if 'pg_dump' in str(d):
                dumps.append(d)
                print(f"[{d.get('ts')}] Host: {d.get('host')} | User: {d.get('user')} | Ev: {d.get('event')} | Dst: {d.get('dst_ip')}:{d.get('dst_port')} ({d.get('dst_host')}) | Cmd: {d.get('cmdline')}")

    print(f"\nTotal eventos pg_dump: {len(dumps)}")

if __name__ == "__main__":
    full_pgdump_audit()
