# Global API Contracts & Data Schemas

This document defines the strict, non-negotiable contract between `api-engine` (Golang) and `tactical-ui` (React). Field names, data types, and nullability must not be altered.

---

## 1. Telemetry Endpoint

*   **Method**: `GET`
*   **Path**: `/api/telemetry`
*   **Query Parameters**:
    *   `day` (integer, required): Investigation day between `1` and `30`.

### Response Payload (`200 OK`)
```json
{
  "day": 15,
  "status": "CRITICAL_EXFILTRATION",
  "emergency": true,
  "total_events": 154200,
  "metrics": {
    "outbound_bandwidth_mb": 4820.5,
    "failed_logins": 1420,
    "compromised_entities": 3
  },
  "anomalies": [
    {
      "timestamp": "2026-10-15T03:14:22Z",
      "anomaly_type": "ZERO_DAY_DB_EXFIL",
      "source_ip": "10.0.4.15",
      "target_ip": "194.26.29.112",
      "severity": "CRITICAL",
      "mitre_tactic": "TA0010: EXFILTRATION",
      "mitre_technique": "T1048.003: Exfiltration Over Alternative Protocol",
      "description": "Massive unauthenticated outbound flow to foreign VPS"
    }
  ]
}
```

---

## 2. Dynamic Topology Endpoint

*   **Method**: `GET`
*   **Path**: `/api/topology`
*   **Query Parameters**:
    *   `day` (integer, required): Investigation day between `1` and `30`.

### Response Payload (`200 OK`)
```json
{
  "day": 15,
  "nodes": [
    {
      "id": "node-vpn-gw",
      "type": "gateway",
      "label": "VPN Gateway (Edge 01)",
      "status": "compromised",
      "ip": "10.0.1.1",
      "position": { "x": 100, "y": 200 }
    },
    {
      "id": "node-db-vault",
      "type": "database",
      "label": "GSEC SQL Vault",
      "status": "compromised",
      "ip": "10.0.4.15",
      "position": { "x": 350, "y": 200 }
    },
    {
      "id": "node-rogue-c2",
      "type": "external",
      "label": "Rogue C2 (Unknown ASN)",
      "status": "hostile",
      "ip": "194.26.29.112",
      "position": { "x": 650, "y": 200 }
    }
  ],
  "edges": [
    {
      "id": "edge-vpn-db",
      "source": "node-vpn-gw",
      "target": "node-db-vault",
      "animated": true,
      "color": "#EF4444",
      "label": "Lateral Movement (SMB)"
    },
    {
      "id": "edge-db-c2",
      "source": "node-db-vault",
      "target": "node-rogue-c2",
      "animated": true,
      "color": "#A855F7",
      "label": "Exfiltration (Port 443 Encrypted)"
    }
  ]
}
```

---

## 3. Active Containment Endpoint

*   **Method**: `POST`
*   **Path**: `/api/containment`
*   **Headers**: `Content-Type: application/json`

### Request Payload
```json
{
  "action": "isolate_subnet",
  "threat_ip": "194.26.29.112"
}
```

### Response Payload (`200 OK`)
```json
{
  "status": "contained",
  "threat_ip": "194.26.29.112",
  "action_executed": "ISOLATE_AND_DROP",
  "summary": "Subnet isolated, rogue ingress rejected, honeypot rerouted via mock iptables. Wazuh Active Response Rule ID: WAZUH-AR-9102 (eBPF XDP Immediate Drop) enforced. Generated Cilium NetworkPolicy descriptor: CiliumNetworkPolicy/cnp-isolate-194-26-29-112 [ingressDeny: 194.26.29.112/32 (L7 pgsql:5432, smb:445 drop), egressDeny: 194.26.29.112/32].",
  "timestamp": "2026-10-15T10:48:02Z",
  "terminal_trace": "[2026-10-15T10:48:02Z] [WAZUH-ACTIVE-RESPONSE] Rule ID: WAZUH-AR-9102 (eBPF XDP Immediate Drop) dispatched on agent-001 (threat_vector=194.26.29.112)\n[2026-10-15T10:48:02Z] [eBPF/XDP] Hook xdp_sec_drop attached to eth0 (action=XDP_DROP, ip=194.26.29.112)\n[2026-10-15T10:48:02Z] iptables -A FORWARD -s 194.26.29.112 -j DROP\n[2026-10-15T10:48:02Z] iptables -A INPUT -s 194.26.29.112 -j REJECT --reject-with icmp-port-unreachable\n[2026-10-15T10:48:02Z] RULE PERSISTED TO /etc/iptables/rules.v4 (MOCK VERIFIED)\n[2026-10-15T10:48:02Z] [CILIUM-L7] Applied CiliumNetworkPolicy/cnp-isolate-194-26-29-112 (ingressDeny: 194.26.29.112/32, L7 pgsql/smb DROP)",
  "wazuh_rule": "Rule ID: WAZUH-AR-9102 (eBPF XDP Immediate Drop)",
  "cilium_policy": "apiVersion: cilium.io/v2\nkind: CiliumNetworkPolicy\nmetadata:\n  name: cnp-isolate-194-26-29-112\n  namespace: gsec-soc\n..."
}
```

---

## 4. Search & Correlation Endpoint

*   **Method**: `POST` / `GET`
*   **Path**: `/api/search` (and alias `/api/query`)
*   **Headers**: `Content-Type: application/json`

### Request Payload (`POST`) or Query Parameters (`GET`)
```json
{
  "query": "SELECT * FROM telemetry WHERE src_ip = '10.0.4.15' OR dst_ip = '194.26.29.112'",
  "ip": "194.26.29.112",
  "days": 7,
  "action": "data_transfer",
  "result": "success",
  "min_bytes": 500000,
  "limit": 50
}
```

### Response Payload (`200 OK`)
```json
{
  "status": "success",
  "query": "SELECT * FROM telemetry WHERE src_ip = '10.0.4.15' OR dst_ip = '194.26.29.112'",
  "execution_time_ms": 0.84,
  "total_scanned": 1679200,
  "matched_records": 145,
  "columns": [
    "timestamp",
    "day",
    "src_ip",
    "dst_ip",
    "bytes",
    "action",
    "result"
  ],
  "rows": [
    {
      "timestamp": "2026-10-15T03:14:22Z",
      "day": 15,
      "src_ip": "10.0.4.15",
      "dst_ip": "194.26.29.112",
      "bytes": 52428800,
      "action": "data_transfer",
      "result": "success"
    }
  ],
  "distribution": [
    {
      "day": 13,
      "count": 5,
      "total_bytes": 62451200,
      "total_mb": 59.6
    },
    {
      "day": 14,
      "count": 20,
      "total_bytes": 524288000,
      "total_mb": 500.0
    },
    {
      "day": 15,
      "count": 120,
      "total_bytes": 4820500000,
      "total_mb": 4597.2
    }
  ]
}
```

