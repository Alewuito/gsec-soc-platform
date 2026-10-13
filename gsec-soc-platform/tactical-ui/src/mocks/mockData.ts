export interface DayTelemetry {
  day: number;
  status: 'NOMINAL' | 'ELEVATED_LATERAL' | 'CRITICAL_EXFILTRATION' | 'CONTAINED';
  emergency: boolean;
  total_events: number;
  metrics: {
    outbound_bandwidth_mb: number;
    failed_logins: number;
    compromised_entities: number;
  };
  anomalies: Array<{
    id: string;
    timestamp: string;
    anomaly_type: string;
    source_ip: string;
    target_ip: string;
    severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
    mitre_tactic: string;
    mitre_technique: string;
    description: string;
  }>;
  intel_feed: string[];
}

export function getTelemetryForDay(day: number, isContained: boolean): DayTelemetry {
  if (isContained && day >= 15) {
    return {
      day,
      status: 'CONTAINED',
      emergency: false,
      total_events: 52100,
      metrics: {
        outbound_bandwidth_mb: 18.2,
        failed_logins: 2,
        compromised_entities: 0,
      },
      anomalies: [
        {
          id: 'anom-c1',
          timestamp: `2026-10-${day.toString().padStart(2, '0')}T10:48:02Z`,
          anomaly_type: 'THREAT_NEUTRALIZED',
          source_ip: '10.0.4.15',
          target_ip: '194.26.29.112',
          severity: 'LOW',
          mitre_tactic: 'TA0040: IMPACT',
          mitre_technique: 'T1498: Network Denial of Service',
          description: 'Host iptables active defense drop active on foreign ingress',
        },
      ],
      intel_feed: [
        '[SEC-CH] Threat IP 194.26.29.112 dropped at edge firewall',
        '[SEC-CH] Honeypot telemetry intercepting residual pings',
        '[SYS-LOG] Integrity hash verified across SQL Vault',
      ],
    };
  }

  if (day >= 15) {
    return {
      day,
      status: 'CRITICAL_EXFILTRATION',
      emergency: true,
      total_events: 154200,
      metrics: {
        outbound_bandwidth_mb: 4820.5,
        failed_logins: 1420,
        compromised_entities: 3,
      },
      anomalies: [
        {
          id: 'anom-15-1',
          timestamp: `2026-10-${day.toString().padStart(2, '0')}T03:14:22Z`,
          anomaly_type: 'ZERO_DAY_DB_EXFIL',
          source_ip: '10.0.4.15',
          target_ip: '194.26.29.112',
          severity: 'CRITICAL',
          mitre_tactic: 'TA0010: EXFILTRATION',
          mitre_technique: 'T1048.003: Exfiltration Over Alternative Protocol',
          description: 'Massive unauthenticated outbound flow from SQL Vault to foreign VPS',
        },
        {
          id: 'anom-15-2',
          timestamp: `2026-10-${day.toString().padStart(2, '0')}T03:18:40Z`,
          anomaly_type: 'LATERAL_SMB_INJECTION',
          source_ip: '10.0.1.1',
          target_ip: '10.0.4.15',
          severity: 'HIGH',
          mitre_tactic: 'TA0008: LATERAL MOVEMENT',
          mitre_technique: 'T1021.002: SMB/Windows Admin Shares',
          description: 'Exploitation of VPN Gateway service account credentials',
        },
      ],
      intel_feed: [
        '[DARKWEB] Database dump offered on Russian breach forum (14.2 GB)',
        '[TELEMETRY] Burst spike: 820 Mbps outbound to unassigned ASN',
        '[OPSEC] Hostile C2 beacon pulse detected every 45 seconds',
      ],
    };
  }

  if (day >= 12) {
    return {
      day,
      status: 'ELEVATED_LATERAL',
      emergency: false,
      total_events: 68400,
      metrics: {
        outbound_bandwidth_mb: 280.4,
        failed_logins: 380,
        compromised_entities: 1,
      },
      anomalies: [
        {
          id: 'anom-12-1',
          timestamp: `2026-10-${day.toString().padStart(2, '0')}T21:04:11Z`,
          anomaly_type: 'ANOMALOUS_VPN_LOGON',
          source_ip: '82.165.197.1',
          target_ip: '10.0.1.1',
          severity: 'HIGH',
          mitre_tactic: 'TA0001: INITIAL ACCESS',
          mitre_technique: 'T1078.002: Domain Accounts',
          description: 'Valid credentials reused from geolocated Tor exit node',
        },
      ],
      intel_feed: [
        '[SEC-CH] Credential stuffing attempt on perimeter VPN',
        '[SEC-CH] Kerberos ticket anomaly detected on Gateway Edge 01',
      ],
    };
  }

  return {
    day,
    status: 'NOMINAL',
    emergency: false,
    total_events: 49500 + Math.floor(Math.sin(day) * 3000),
    metrics: {
      outbound_bandwidth_mb: 42.1 + (day * 1.5),
      failed_logins: 8 + (day % 4),
      compromised_entities: 0,
    },
    anomalies: [],
    intel_feed: [
      '[HEALTH] All 42 nodes reporting heartbeat: 100% SLA',
      '[CRYPTO] TLS 1.3 tunnels active across all external endpoints',
      '[MONITOR] Baseline traffic profile within 99.4% confidence interval',
    ],
  };
}
