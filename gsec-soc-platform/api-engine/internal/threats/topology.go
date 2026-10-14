package threats

// =============================================================================
// MÁQUINA DE ESTADOS DE AMENAZAS — TOPOLOGÍA DINÁMICA Y DETECCIÓN (NODO 2)
// =============================================================================
//
// PROPÓSITO:
//   Este paquete implementa la lógica de inteligencia de amenazas que determina
//   el estado de la red para cualquier día dado (1-30). Es el "cerebro" que
//   decide qué nodos están comprometidos, qué aristas mostrar, y si se debe
//   activar el modo de emergencia.
//
// FUNCIONES PRINCIPALES:
//   1. EvaluateDay(day)    → Devuelve status, emergency, y anomalías del día
//   2. BuildTopology(day)  → Construye el grafo de nodos y aristas del día
//
// NARRATIVA DE LA INVESTIGACIÓN (30 DÍAS):
//   ┌─────────┬──────────────────────────────────────────────────────────────┐
//   │ Días    │ Estado de la red                                             │
//   ├─────────┼──────────────────────────────────────────────────────────────┤
//   │  1–11   │ NOMINAL — Tráfico normal, todos los nodos seguros            │
//   │  12     │ VPN Gateway comprometido. Movimiento lateral detectado       │
//   │  13     │ Escalada: intentos de autenticación masivos                  │
//   │  14     │ Pre-ataque: SQL Vault bajo sondeo activo                     │
//   │  15     │ 🚨 EXFILTRACIÓN MASIVA — Zero-Day activo                     │
//   │         │   → SQL Vault comprometido                                   │
//   │         │   → Arista púrpura hacia C2 hostil (194.26.29.112)           │
//   │         │   → emergency = true (dispara covert alert en UI)            │
//   │  16–30  │ Post-contención (investigación forense en curso)             │
//   └─────────┴──────────────────────────────────────────────────────────────┘
//
// =============================================================================

import (
	"fmt"
	"gsec-soc-platform/api-engine/internal/models"
)

// EvaluateDay evalúa el estado de seguridad de un día específico.
// Devuelve el status del día, si está en estado de emergencia, y las anomalías asociadas.
func EvaluateDay(day int) (status string, emergency bool, anomalies []models.AnomalyDetail) {
	if day >= 15 {
		timestamp := fmt.Sprintf("2026-10-%02dT03:14:22Z", day)
		if day == 15 {
			timestamp = "2026-10-15T03:14:22Z"
		}
		return "CRITICAL_EXFILTRATION", true, []models.AnomalyDetail{
			{
				Timestamp:      timestamp,
				AnomalyType:    "ZERO_DAY_DB_EXFIL",
				SourceIP:       "10.0.4.15",
				TargetIP:       "194.26.29.112",
				Severity:       "CRITICAL",
				MitreTactic:    "TA0010: EXFILTRATION",
				MitreTechnique: "T1048.003: Exfiltration Over Alternative Protocol",
				Description:    "Massive unauthenticated outbound flow to foreign VPS",
			},
			{
				Timestamp:      fmt.Sprintf("2026-10-%02dT02:58:11Z", day),
				AnomalyType:    "PRIVILEGE_ESCALATION",
				SourceIP:       "10.0.1.1",
				TargetIP:       "10.0.4.15",
				Severity:       "HIGH",
				MitreTactic:    "TA0004: PRIVILEGE ESCALATION",
				MitreTechnique: "T1068: Exploitation for Privilege Escalation",
				Description:    "Unauthorized elevation of database service account credentials",
			},
		}
	}

	if day >= 12 {
		return "COMPROMISED", false, []models.AnomalyDetail{
			{
				Timestamp:      fmt.Sprintf("2026-10-%02dT14:22:10Z", day),
				AnomalyType:    "LATERAL_MOVEMENT",
				SourceIP:       "10.0.1.1",
				TargetIP:       "10.0.4.15",
				Severity:       "HIGH",
				MitreTactic:    "TA0008: LATERAL MOVEMENT",
				MitreTechnique: "T1021.002: SMB/Windows Admin Shares",
				Description:    "Suspicious internal SMB session initiated from VPN gateway",
			},
			{
				Timestamp:      fmt.Sprintf("2026-10-%02dT09:12:44Z", day),
				AnomalyType:    "CREDENTIAL_SPRAY",
				SourceIP:       "10.0.1.1",
				TargetIP:       "10.0.3.5",
				Severity:       "MEDIUM",
				MitreTactic:    "TA0006: CREDENTIAL ACCESS",
				MitreTechnique: "T1110.003: Password Spraying",
				Description:    "High-volume failed Kerberos/LDAP authentication bursts across service accounts",
			},
		}
	}

	return "NOMINAL", false, []models.AnomalyDetail{}
}

// BuildTopology construye el grafo de red para el día consultado,
// actualizando el estado de nodos y aristas de acuerdo con la fase de la amenaza.
func BuildTopology(day int) models.TopologyResponse {
	// Determinar estados de los nodos según el día
	vpnStatus := "secure"
	if day >= 12 {
		vpnStatus = "compromised"
	}

	dbStatus := "secure"
	if day >= 15 {
		dbStatus = "compromised"
	}

	nodes := []models.TopologyNode{
		{
			ID:       "node-vpn-gw",
			Type:     "gateway",
			Label:    "VPN Gateway (Edge 01)",
			Status:   vpnStatus,
			IP:       "10.0.1.1",
			Position: models.NodePosition{X: 100, Y: 200},
		},
		{
			ID:       "node-web-srv",
			Type:     "server",
			Label:    "Web Application Server",
			Status:   "secure",
			IP:       "10.0.2.10",
			Position: models.NodePosition{X: 250, Y: 100},
		},
		{
			ID:       "node-ad-ldap",
			Type:     "server",
			Label:    "Active Directory / LDAP",
			Status:   "secure",
			IP:       "10.0.3.5",
			Position: models.NodePosition{X: 250, Y: 300},
		},
		{
			ID:       "node-db-vault",
			Type:     "database",
			Label:    "GSEC SQL Vault",
			Status:   dbStatus,
			IP:       "10.0.4.15",
			Position: models.NodePosition{X: 350, Y: 200},
		},
	}

	edges := []models.TopologyEdge{
		{
			ID:       "edge-vpn-web",
			Source:   "node-vpn-gw",
			Target:   "node-web-srv",
			Animated: false,
			Color:    "#3B82F6",
			Label:    "HTTP / Reverse Proxy",
		},
		{
			ID:       "edge-web-ad",
			Source:   "node-web-srv",
			Target:   "node-ad-ldap",
			Animated: false,
			Color:    "#3B82F6",
			Label:    "LDAP Auth",
		},
	}

	// Arista VPN <-> DB
	if day >= 12 {
		edges = append(edges, models.TopologyEdge{
			ID:       "edge-vpn-db",
			Source:   "node-vpn-gw",
			Target:   "node-db-vault",
			Animated: true,
			Color:    "#EF4444",
			Label:    "Lateral Movement (SMB)",
		})
	} else {
		edges = append(edges, models.TopologyEdge{
			ID:       "edge-vpn-db",
			Source:   "node-vpn-gw",
			Target:   "node-db-vault",
			Animated: false,
			Color:    "#22C55E",
			Label:    "Encrypted Tunnel (WireGuard)",
		})
	}

	// Día >= 15: se agrega el nodo hostil C2 y la arista de exfiltración
	if day >= 15 {
		nodes = append(nodes, models.TopologyNode{
			ID:       "node-rogue-c2",
			Type:     "external",
			Label:    "Rogue C2 (Unknown ASN)",
			Status:   "hostile",
			IP:       "194.26.29.112",
			Position: models.NodePosition{X: 650, Y: 200},
		})

		edges = append(edges, models.TopologyEdge{
			ID:       "edge-db-c2",
			Source:   "node-db-vault",
			Target:   "node-rogue-c2",
			Animated: true,
			Color:    "#A855F7",
			Label:    "Exfiltration (Port 443 Encrypted)",
		})
	}

	return models.TopologyResponse{
		Day:   day,
		Nodes: nodes,
		Edges: edges,
	}
}
