import gzip
import json
from pathlib import Path

edr_file = Path("output/waves/wave1/edr/edr_2026-10-15.jsonl.gz")
count = 0
events = []

with gzip.open(edr_file, "rt", encoding="utf-8", errors="ignore") as f:
    for line in f:
        ev = json.loads(line)
        cmd = (ev.get("cmdline") or "").lower()
        img = (ev.get("image") or "").lower()
        # Look for suspicious command lines
        if any(k in cmd or k in img for k in [
            "powershell", "rundll32", "certutil", "cve-", "malaka", 
            "mimikatz", "psexec", "whoami", "vssadmin", "wscript", "cscript"
        ]):
            count += 1
            events.append(ev)

print(f"Total eventos EDR sospechosos: {count}")
for ev in events[:20]:
    print(f"[{ev.get('ts')}] User: {ev.get('user')} | Host: {ev.get('host')} | Img: {ev.get('image')} | Cmd: {ev.get('cmdline')}")

# Check network connections in EDR (event == 'network_connect')
net_events = []
with gzip.open(edr_file, "rt", encoding="utf-8", errors="ignore") as f:
    for line in f:
        ev = json.loads(line)
        if ev.get("event") == "network_connect":
            dst_ip = ev.get("dst_ip", "")
            # check if external (not 10.x.x.x, 192.168.x.x, 127.x.x.x)
            if not dst_ip.startswith("10.") and not dst_ip.startswith("127.") and not dst_ip.startswith("192.168."):
                net_events.append(ev)

print(f"\nTotal conexiones externas EDR: {len(net_events)}")
for ev in net_events[:15]:
    print(f"[{ev.get('ts')}] Host: {ev.get('host')} | User: {ev.get('user')} | Dst: {ev.get('dst_ip')}:{ev.get('dst_port')} ({ev.get('dst_host')}) | Img: {ev.get('image')}")
