import urllib.request
import json

url = 'https://api.github.com/repos/SergioCyber/malackathon-2026-incidente-gsec/releases'
req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0', 'Accept': 'application/vnd.github+json'})
try:
    with urllib.request.urlopen(req) as resp:
        releases = json.loads(resp.read().decode('utf-8'))
        print(f"Total releases encontradas: {len(releases)}")
        for r in releases:
            print(f"Tag: {r.get('tag_name')} | Name: {r.get('name')} | Published: {r.get('published_at')}")
            for a in r.get('assets', []):
                print(f"   - Asset: {a.get('name')} ({a.get('size')} bytes)")
                print(f"     URL: {a.get('browser_download_url')}")
except Exception as e:
    print('Error consultando releases de GitHub:', e)
