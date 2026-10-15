import re
from pathlib import Path

html = Path("portal_page.html").read_text(encoding="utf-8")
# Remove scripts and styles
text_no_script = re.sub(r'<script.*?</script>', '', html, flags=re.DOTALL)
text_no_script = re.sub(r'<style.*?</style>', '', text_no_script, flags=re.DOTALL)

# Find all links
links = re.findall(r'<a[^>]+href=["\']([^"\']+)["\'][^>]*>(.*?)</a>', text_no_script, flags=re.DOTALL)
print("=== ENLACES DEL PORTAL ===")
for href, anchor in links:
    clean_anchor = re.sub(r'<[^>]+>', '', anchor).strip()
    print(f"{clean_anchor} -> {href}")

# Clean readable text
clean_text = re.sub(r'<[^>]+>', '\n', text_no_script)
lines = [l.strip() for l in clean_text.splitlines() if l.strip()]
output_text = "\n".join(lines)
Path("portal_clean.txt").write_text(output_text, encoding="utf-8")
print(f"\n[OK] Guardado portal_clean.txt ({len(lines)} lineas)")
