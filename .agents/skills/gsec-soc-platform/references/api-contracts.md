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
  "summary": "Subnet isolated, rogue ingress rejected, honeypot rerouted via mock iptables.",
  "timestamp": "2026-10-15T10:48:02Z",
  "terminal_trace": "[2026-10-15T10:48:02Z] iptables -A FORWARD -s 194.26.29.112 -j DROP\n[2026-10-15T10:48:02Z] iptables -A INPUT -s 194.26.29.112 -j REJECT --reject-with icmp-port-unreachable\n[2026-10-15T10:48:02Z] RULE PERSISTED TO /etc/iptables/rules.v4 (MOCK VERIFIED)"
}
```
