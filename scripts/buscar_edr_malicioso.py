import gzip
import json

def find_malicious_edr_filtered():
    print("=== FILTERED EDR SEARCH IN WAVE 2 ===")
    benign_images = ['x64dbg.exe', 'chrome.exe', 'msedge.exe', 'excel.exe', 'winword.exe', 'python.exe', 'code.exe', 'git.exe', 'conhost.exe']
    with gzip.open('output/waves/wave2/edr/edr_2026-10-15.jsonl.gz', 'rt', encoding='utf-8') as f:
        for line in f:
            d = json.loads(line)
            signed = d.get('signed')
            image = (d.get('image') or '')
            image_lower = image.lower()
            cmdline = (d.get('cmdline') or '')
            event = d.get('event')
            fpath = (d.get('file_path') or '')

            if any(b in image_lower for b in benign_images):
                continue

            # Check if unsigned or in suspicious directories (ProgramData, AppData, Temp, etc.)
            if signed is False or any(s in image_lower or s in fpath.lower() for s in ['programdata', 'temp', 'appdata\\local\\temp', 'svchost_upd', 'updatecheck']):
                print(f"[{d.get('ts')}] Host: {d.get('host')} | User: {d.get('user')} | Ev: {event} | Img: {image} | Cmd: {cmdline} | Path: {fpath} | SHA: {d.get('sha256')}")

if __name__ == "__main__":
    find_malicious_edr_filtered()
