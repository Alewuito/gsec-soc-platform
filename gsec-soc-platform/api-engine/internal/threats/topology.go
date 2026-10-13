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
//   │ Días    │ Estado de la red                                           │
//   ├─────────┼──────────────────────────────────────────────────────────────┤
//   │  1–11   │ NOMINAL — Tráfico normal, todos los nodos seguros          │
//   │  12     │ VPN Gateway comprometido. Movimiento lateral detectado     │
//   │  13     │ Escalada: intentos de autenticación masivos                │
//   │  14     │ Pre-ataque: SQL Vault bajo sondeo activo                   │
//   │  15     │ 🚨 EXFILTRACIÓN MASIVA — Zero-Day activo                   │
//   │         │   → SQL Vault comprometido                                 │
//   │         │   → Arista púrpura hacia C2 hostil (194.26.29.112)         │
//   │         │   → emergency = true (dispara covert alert en UI)          │
//   │  16–30  │ Post-contención (depende de si el analista actuó)          │
//   └─────────┴──────────────────────────────────────────────────────────────┘
//
// =============================================================================

import (
	"gsec-soc-platform/api-engine/internal/models"
)

// =============================================================================
// FUNCIÓN 1: EvaluateDay — Evaluar el estado de seguridad de un día
// =============================================================================
//
// TODO: Implementar esta función.
//
// Recibe: day (int, 1-30)
// Devuelve:
//   - status (string):    "NOMINAL" | "COMPROMISED" | "CRITICAL_EXFILTRATION"
//   - emergency (bool):   true solo si day >= 15
//   - anomalies ([]models.AnomalyDetail): lista de amenazas detectadas ese día
//
// LÓGICA:
//
//   if day < 12 {
//       return "NOMINAL", false, []models.AnomalyDetail{}
//   }
//
//   if day >= 12 && day < 15 {
//       // Hay compromiso parcial pero no exfiltración masiva
//       // Devolver anomalías de tipo "LATERAL_MOVEMENT" y "CREDENTIAL_SPRAY"
//       return "COMPROMISED", false, anomalies
//   }
//
//   if day >= 15 {
//       // EVENTO CRÍTICO: exfiltración zero-day activa
//       // Anomalías de tipo "ZERO_DAY_DB_EXFIL" con severidad CRITICAL
//       // Tácticas MITRE: TA0010 (Exfiltration), T1048.003
//       return "CRITICAL_EXFILTRATION", true, anomalies
//   }
//
// EJEMPLO de anomalía para day=15:
//   models.AnomalyDetail{
//       Timestamp:      "2026-10-15T03:14:22Z",
//       AnomalyType:    "ZERO_DAY_DB_EXFIL",
//       SourceIP:       "10.0.4.15",
//       TargetIP:       "194.26.29.112",
//       Severity:       "CRITICAL",
//       MitreTactic:    "TA0010: EXFILTRATION",
//       MitreTechnique: "T1048.003: Exfiltration Over Alternative Protocol",
//       Description:    "Massive unauthenticated outbound flow to foreign VPS",
//   }
//
// =============================================================================

func EvaluateDay(day int) (status string, emergency bool, anomalies []models.AnomalyDetail) {
	// TODO: Implementar la máquina de estados completa aquí.
	//       Por ahora devuelve valores por defecto (nominal).

	if day >= 15 {
		return "CRITICAL_EXFILTRATION", true, []models.AnomalyDetail{
			// TODO: Rellenar con anomalías reales del día 15
		}
	}

	if day >= 12 {
		return "COMPROMISED", false, []models.AnomalyDetail{
			// TODO: Rellenar con anomalías de movimiento lateral
		}
	}

	return "NOMINAL", false, []models.AnomalyDetail{}
}

// =============================================================================
// FUNCIÓN 2: BuildTopology — Construir el grafo de red del día
// =============================================================================
//
// TODO: Implementar esta función.
//
// Recibe: day (int, 1-30)
// Devuelve: models.TopologyResponse con los nodos y aristas del grafo
//
// NODOS BASE (siempre presentes):
//   ┌──────────────────────────────────────────────────────────────────────┐
//   │ ID              │ Tipo     │ Label                   │ IP          │
//   ├──────────────────────────────────────────────────────────────────────┤
//   │ node-vpn-gw     │ gateway  │ VPN Gateway (Edge 01)   │ 10.0.1.1   │
//   │ node-web-srv    │ server   │ Web Application Server  │ 10.0.2.10  │
//   │ node-ad-ldap    │ server   │ Active Directory / LDAP │ 10.0.3.5   │
//   │ node-db-vault   │ database │ GSEC SQL Vault          │ 10.0.4.15  │
//   └──────────────────────────────────────────────────────────────────────┘
//
// NODO HOSTIL (aparece solo a partir del día 15):
//   │ node-rogue-c2   │ external │ Rogue C2 (Unknown ASN)  │ 194.26.29.112 │
//
// ARISTAS BASE (siempre presentes):
//   - edge-vpn-web:   VPN Gateway ←→ Web Server (tráfico normal, azul)
//   - edge-vpn-db:    VPN Gateway ←→ SQL Vault  (tráfico normal, verde)
//   - edge-web-ad:    Web Server  ←→ Active Directory (autenticación)
//
// ARISTAS DINÁMICAS (cambian con el día):
//   - day >= 12: edge-vpn-db cambia a rojo (#EF4444), animated=true
//     Label: "Lateral Movement (SMB)"
//
//   - day >= 15: Se añade edge-db-c2 (SQL Vault → Rogue C2)
//     Color: "#A855F7" (púrpura), animated=true
//     Label: "Exfiltration (Port 443 Encrypted)"
//
// POSICIONES (x, y) sugeridas para el layout del grafo:
//   node-vpn-gw:   { x: 100, y: 200 }
//   node-web-srv:  { x: 250, y: 100 }
//   node-ad-ldap:  { x: 250, y: 300 }
//   node-db-vault: { x: 400, y: 200 }
//   node-rogue-c2: { x: 650, y: 200 }
//
// =============================================================================

func BuildTopology(day int) models.TopologyResponse {
	// TODO: Implementar la construcción completa del grafo.
	//       Por ahora devuelve una estructura vacía.

	response := models.TopologyResponse{
		Day:   day,
		Nodes: []models.TopologyNode{},
		Edges: []models.TopologyEdge{},
	}

	// ----- PASO A: Definir los nodos base (siempre presentes) -----
	//
	// TODO: Crear los 4 nodos internos con su estado:
	//   - Si day < 12: todos con Status = "secure"
	//   - Si day >= 12: node-vpn-gw con Status = "compromised"
	//   - Si day >= 15: node-db-vault también con Status = "compromised"

	// ----- PASO B: Añadir nodo hostil si day >= 15 -----
	//
	// TODO: Añadir node-rogue-c2 con Status = "hostile"

	// ----- PASO C: Definir las aristas base -----
	//
	// TODO: Crear las aristas internas con colores normales

	// ----- PASO D: Modificar aristas según el día -----
	//
	// TODO: Si day >= 12, edge-vpn-db pasa a rojo y animated
	// TODO: Si day >= 15, añadir edge-db-c2 (púrpura, animated)

	return response
}
