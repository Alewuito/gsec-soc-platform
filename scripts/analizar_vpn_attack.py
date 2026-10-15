import gzip
import csv
from collections import Counter
from pathlib import Path

vpn_file = Path("output/waves/wave1/vpn/vpn_events.csv.gz")
with gzip.open(vpn_file, "rt", encoding="utf-8", errors="ignore") as f:
    reader = csv.DictReader(f)
    rows = list(reader)

failures = [r for r in rows if r.get("result") == "failure"]
successes = [r for r in rows if r.get("result") == "success"]
print(f"Total sesiones VPN: {len(rows)} | Fallos: {len(failures)} | Exitos: {len(successes)}")

ip_counts = Counter(r.get("src_ip") for r in failures)
print("\nTop 10 IPs de origen de fallos VPN:")
for ip, count in ip_counts.most_common(10):
    sample = next(r for r in failures if r.get("src_ip") == ip)
    print(f"  IP: {ip} ({sample.get('src_country')}, ASN {sample.get('src_asn')}) -> {count} intentos")

user_counts = Counter(r.get("user") for r in failures)
print("\nTop 15 usuarios atacados en VPN:")
for u, count in user_counts.most_common(15):
    print(f"  Usuario: {u} -> {count} fallos")

# Check if any attacker IP succeeded!
attacker_ips = set(ip_counts.keys())
suspicious_success = [r for r in successes if r.get("src_ip") in attacker_ips]
print(f"\nConexiones exitosas desde IPs que tuvieron fallos: {len(suspicious_success)}")
for r in suspicious_success:
    print(f"  {r.get('ts')} | User: {r.get('user')} | IP: {r.get('src_ip')} ({r.get('src_country')}) | Assigned: {r.get('assigned_ip')} | MFA: {r.get('mfa_method')}")

# Also check all successes in Wave 1
print(f"\nTodas las conexiones exitosas en Wave 1 ({len(successes)}):")
for r in successes[:15]:
    print(f"  {r.get('ts')} | User: {r.get('user')} | IP: {r.get('src_ip')} ({r.get('src_country')}) | Assigned: {r.get('assigned_ip')} | MFA: {r.get('mfa_method')}")
