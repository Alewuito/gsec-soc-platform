import duckdb
import json
from pathlib import Path

print("=== EXTRACCION DE TELEMETRIA REAL DESDE incidente_gsec.duckdb ===")

con = duckdb.connect("incidente_gsec.duckdb", read_only=True)

# 1. Daily counts across proxy, edr, winsec, firewall, dns, dbaudit
print("[*] Calculando metricas reales por dia...")
query_daily = """
WITH dias AS (
    SELECT UNNEST(generate_series(DATE '2026-09-07', DATE '2026-10-06', INTERVAL 1 DAY))::DATE as dia
),
proxy_d AS (
    SELECT strftime(ts, '%Y-%m-%d')::DATE as dia, count(*) as cnt, sum(bytes_out) as bytes_out
    FROM proxy GROUP BY dia
),
firewall_d AS (
    SELECT strftime(ts, '%Y-%m-%d')::DATE as dia, count(*) as cnt, sum(bytes_sent) as bytes_sent
    FROM firewall GROUP BY dia
),
edr_d AS (
    SELECT strftime(ts, '%Y-%m-%d')::DATE as dia, count(*) as cnt
    FROM edr GROUP BY dia
),
winsec_d AS (
    SELECT strftime(ts, '%Y-%m-%d')::DATE as dia, count(*) as cnt,
           count(*) FILTER (WHERE event_id = 4625) as failed_logins
    FROM winsec GROUP BY dia
),
dns_d AS (
    SELECT strftime(ts, '%Y-%m-%d')::DATE as dia, count(*) as cnt
    FROM dns GROUP BY dia
),
dbaudit_d AS (
    SELECT strftime(ts, '%Y-%m-%d')::DATE as dia, count(*) as cnt
    FROM dbaudit GROUP BY dia
)
SELECT 
    d.dia,
    COALESCE(p.cnt, 0) + COALESCE(f.cnt, 0) + COALESCE(e.cnt, 0) + COALESCE(w.cnt, 0) + COALESCE(dns.cnt, 0) + COALESCE(db.cnt, 0) as total_events,
    ROUND((COALESCE(p.bytes_out, 0) + COALESCE(f.bytes_sent, 0)) / (1024.0 * 1024.0), 2) as outbound_mb,
    COALESCE(w.failed_logins, 0) as failed_logins
FROM dias d
LEFT JOIN proxy_d p ON d.dia = p.dia
LEFT JOIN firewall_d f ON d.dia = f.dia
LEFT JOIN edr_d e ON d.dia = e.dia
LEFT JOIN winsec_d w ON d.dia = w.dia
LEFT JOIN dns_d dns ON d.dia = dns.dia
LEFT JOIN dbaudit_d db ON d.dia = db.dia
ORDER BY d.dia;
"""

rows = con.execute(query_daily).fetchall()
timeline = []

for i, r in enumerate(rows, start=1):
    dia_str = str(r[0])
    total_events = int(r[1])
    outbound_mb = float(r[2])
    failed_logins = int(r[3])
    
    # Assess status based on real milestones:
    # 2026-09-11: Phishing lgarcia (Day 5)
    # 2026-09-17: LSASS & SMB lateral movement (Day 11)
    # 2026-09-21: DB exfiltration 1.38 GB (Day 15)
    # 2026-10-05: Malaka Locker ransomware (Day 29)
    status = "NOMINAL"
    emergency = False
    compromised_entities = 0
    anomalies = []
    
    if dia_str == "2026-09-11":
        status = "SUSPICIOUS_BEACONING"
        compromised_entities = 1
        anomalies.append({
            "anomaly_type": "SPEAR_PHISHING_POC",
            "target_ip": "10.10.21.17",
            "severity": "HIGH",
            "details": "Descarga de PoC_CVE-2026-4418.zip y primer beacon a api.telemetry-sync.example"
        })
    elif dia_str == "2026-09-17":
        status = "LATERAL_MOVEMENT"
        compromised_entities = 2
        anomalies.append({
            "anomaly_type": "LSASS_CREDENTIAL_DUMP",
            "target_ip": "10.10.5.21",
            "severity": "CRITICAL",
            "details": "Acceso SMB a srv-files-01 con credencial robada adm_lab y lectura de backup_intel.ps1"
        })
    elif dia_str == "2026-09-21":
        status = "CRITICAL_EXFILTRATION"
        emergency = True
        compromised_entities = 3
        anomalies.append({
            "anomaly_type": "ZERO_DAY_DB_EXFIL",
            "target_ip": "203.0.113.60",
            "severity": "CRITICAL",
            "details": "Exfiltracion de 184.230 registros de intel.case_intel (1.38 GB en 276 lotes PUT)"
        })
    elif dia_str == "2026-10-05":
        status = "RANSOMWARE_OUTBREAK"
        emergency = True
        compromised_entities = 25
        anomalies.append({
            "anomaly_type": "MALAKA_LOCKER_RANSOMWARE",
            "target_ip": "10.10.5.21",
            "severity": "CRITICAL",
            "details": "Propagacion de malaka_svc.exe sobre 25 endpoints hasta aislamiento de VLANs a las 02:58 UTC"
        })
    
    entry = {
        "day": i,
        "date": dia_str,
        "status": status,
        "emergency": emergency,
        "total_events": total_events,
        "metrics": {
            "outbound_bandwidth_mb": outbound_mb,
            "failed_logins": failed_logins,
            "compromised_entities": compromised_entities
        },
        "anomalies": anomalies
    }
    timeline.append(entry)

out_file = Path("gsec-soc-platform/api-engine/data/real_timeline.json")
out_file.parent.mkdir(parents=True, exist_ok=True)
with open(out_file, "w", encoding="utf-8") as f:
    json.dump({"timeline": timeline}, f, indent=2)

print(f"[OK] Telemetria real extraida y guardada en {out_file} (30 dias reales)")
for t in timeline:
    if t["status"] != "NOMINAL":
        print(f"  Dia {t['day']} ({t['date']}): {t['status']} | {t['total_events']:,} eventos | {t['metrics']['outbound_bandwidth_mb']} MB out | Comp: {t['metrics']['compromised_entities']}")
