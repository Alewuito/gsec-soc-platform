import gzip
import json

def inspect():
    with gzip.open('output/waves/wave2/edr/edr_2026-10-15.jsonl.gz', 'rt', encoding='utf-8') as f:
        first = True
        for line in f:
            d = json.loads(line)
            if first:
                print("EDR keys:", list(d.keys()))
                first = False
            host = d.get('host', '')
            user = d.get('user', '')
            act = d.get('action', '')
            proc = d.get('process_name', '')
            cmd = d.get('process_command_line', '')
            
            # Check interesting actions or hosts
            if 'ws-plt' in host or user == 'bmuniz' or 'svchost' in cmd or 'postgres' in cmd:
                print(f"[{d.get('ts')}] {host} | {user} | {act} | {proc} | {cmd}")

if __name__ == "__main__":
    inspect()
