package models

// =============================================================================
// MODELOS DE DATOS Y CONTRATOS API
// =============================================================================
//
// PROPÓSITO:
//   Este archivo define TODAS las estructuras de datos (structs) que se usan
//   como contrato entre el backend Go y el frontend React.
//
//   ⚠️  REGLA ABSOLUTA: Los nombres de los campos JSON NO se pueden cambiar.
//   El frontend ya está construido esperando exactamente estos campos.
//   Cualquier cambio en un nombre de campo JSON romperá la interfaz.
//
// REFERENCIA CANÓNICA:
//   docs/plan_equipo/ESPECIFICACION_TECNICA_ROLES_BACKEND_FRONTEND.md
//
// =============================================================================

// =============================================================================
// 1. MODELO DE EVENTO DE LOG (para el generador y DuckDB)
// =============================================================================
//
// Representa un único evento de telemetría de red capturado por los sensores.
// Estos eventos se generan con cmd/generator y se almacenan en archivos JSON
// que DuckDB ingiere para consultas analíticas.
//
// Volumen esperado: ~50,000 eventos/día normal, ~150,000 en día 15 (surge)
// =============================================================================

type LogEvent struct {
	Timestamp string `json:"timestamp"` // ISO 8601 UTC: "2026-10-15T03:14:22Z"
	Day       int    `json:"day"`       // Día de investigación (1–30)
	SrcIP     string `json:"src_ip"`    // IP origen
	DstIP     string `json:"dst_ip"`    // IP destino
	Bytes     int64  `json:"bytes"`     // Bytes transferidos
	Action    string `json:"action"`    // "network_flow" | "auth_attempt" | "data_transfer" | "dns_query"
	Result    string `json:"result"`    // "success" | "failure" | "blocked"
}

// =============================================================================
// 2. RESPUESTA DEL ENDPOINT /api/telemetry
// =============================================================================
//
// Esta es la estructura que devuelve GET /api/telemetry?day=N
//
// El frontend la consume para:
//   - Mostrar las métricas superiores (total eventos, MB transferidos, logins fallidos)
//   - Renderizar los badges MITRE ATT&CK con las anomalías detectadas
//   - Activar el modo de emergencia (covert alert) cuando emergency == true
//
// EJEMPLO de respuesta para day=15:
//   {
//     "day": 15,
//     "status": "CRITICAL_EXFILTRATION",
//     "emergency": true,
//     "total_events": 154200,
//     "metrics": { "outbound_bandwidth_mb": 4820.5, "failed_logins": 1420, ... },
//     "anomalies": [ { "anomaly_type": "ZERO_DAY_DB_EXFIL", ... } ]
//   }
// =============================================================================

type TelemetryResponse struct {
	Day         int               `json:"day"`          // Día consultado (1–30)
	Status      string            `json:"status"`       // "NOMINAL" | "COMPROMISED" | "CRITICAL_EXFILTRATION"
	Emergency   bool              `json:"emergency"`    // true solo en día >= 15 (dispara covert alert en UI)
	TotalEvents int64             `json:"total_events"` // Conteo total de eventos de ese día
	Metrics     TelemetryMetrics  `json:"metrics"`      // Métricas agregadas
	Anomalies   []AnomalyDetail   `json:"anomalies"`    // Lista de amenazas detectadas (puede estar vacía)
}

// TelemetryMetrics contiene los indicadores clave de rendimiento (KPIs)
// que aparecen en las tarjetas superiores del dashboard.
type TelemetryMetrics struct {
	OutboundBandwidthMB  float64 `json:"outbound_bandwidth_mb"`  // Total MB salientes del día
	FailedLogins         int     `json:"failed_logins"`          // Intentos de autenticación fallidos
	CompromisedEntities  int     `json:"compromised_entities"`   // Nº de entidades comprometidas
}

// AnomalyDetail describe una amenaza concreta detectada en un día.
// Cada anomalía lleva su clasificación MITRE ATT&CK para que el frontend
// muestre los pill badges con la taxonomía correcta.
type AnomalyDetail struct {
	Timestamp      string `json:"timestamp"`       // Cuándo se detectó (ISO 8601)
	AnomalyType    string `json:"anomaly_type"`    // "ZERO_DAY_DB_EXFIL" | "LATERAL_MOVEMENT" | etc.
	SourceIP       string `json:"source_ip"`       // IP origen de la amenaza
	TargetIP       string `json:"target_ip"`       // IP destino de la amenaza
	Severity       string `json:"severity"`        // "CRITICAL" | "HIGH" | "MEDIUM" | "LOW"
	MitreTactic    string `json:"mitre_tactic"`    // Ej: "TA0010: EXFILTRATION"
	MitreTechnique string `json:"mitre_technique"` // Ej: "T1048.003: Exfiltration Over Alternative Protocol"
	Description    string `json:"description"`     // Descripción legible de la amenaza
}

// =============================================================================
// 3. RESPUESTA DEL ENDPOINT /api/topology
// =============================================================================
//
// Esta es la estructura que devuelve GET /api/topology?day=N
//
// El frontend la consume para renderizar el grafo de red (TopologyGraph.tsx)
// con nodos y aristas que cambian de estado según el día de la investigación.
//
// REGLAS DE ESTADO POR DÍA:
//   day < 12:   Todos los nodos "secure", aristas verdes/azules, sin animación
//   day 12-14:  node-vpn-gw pasa a "compromised", arista roja animada
//   day >= 15:  node-db-vault también "compromised", nueva arista púrpura
//               hacia node-rogue-c2 (IP hostil 194.26.29.112)
//
// EJEMPLO de respuesta para day=15:
//   {
//     "day": 15,
//     "nodes": [
//       { "id": "node-vpn-gw", "type": "gateway", "status": "compromised", ... },
//       { "id": "node-rogue-c2", "type": "external", "status": "hostile", ... }
//     ],
//     "edges": [
//       { "id": "edge-db-c2", "animated": true, "color": "#A855F7", ... }
//     ]
//   }
// =============================================================================

type TopologyResponse struct {
	Day   int             `json:"day"`   // Día consultado
	Nodes []TopologyNode  `json:"nodes"` // Nodos del grafo de red
	Edges []TopologyEdge  `json:"edges"` // Aristas (conexiones) entre nodos
}

// TopologyNode representa una entidad en la red corporativa.
// El frontend usa las posiciones (X, Y) para colocar los nodos en el canvas.
type TopologyNode struct {
	ID       string         `json:"id"`       // Identificador único: "node-vpn-gw", "node-db-vault", etc.
	Type     string         `json:"type"`     // "gateway" | "database" | "server" | "external"
	Label    string         `json:"label"`    // Nombre legible: "VPN Gateway (Edge 01)"
	Status   string         `json:"status"`   // "secure" | "compromised" | "hostile"
	IP       string         `json:"ip"`       // Dirección IP del nodo
	Position NodePosition   `json:"position"` // Coordenadas X/Y para el layout del grafo
}

type NodePosition struct {
	X float64 `json:"x"`
	Y float64 `json:"y"`
}

// TopologyEdge representa una conexión entre dos nodos.
// animated=true hace que el frontend muestre flujo de paquetes en la arista.
type TopologyEdge struct {
	ID       string `json:"id"`       // Identificador único: "edge-vpn-db", "edge-db-c2"
	Source   string `json:"source"`   // ID del nodo origen
	Target   string `json:"target"`   // ID del nodo destino
	Animated bool   `json:"animated"` // true = animación de tráfico activo
	Color    string `json:"color"`    // Color hex: "#22C55E" (verde), "#EF4444" (rojo), "#A855F7" (púrpura)
	Label    string `json:"label"`    // Descripción: "Lateral Movement (SMB)"
}

// =============================================================================
// 4. REQUEST Y RESPONSE DEL ENDPOINT POST /api/containment
// =============================================================================
//
// El frontend envía un POST cuando el analista ejecuta el Playbook SOAR
// (paso de "Aislar Subred" en SoarSequence.tsx).
//
// El backend recibe la IP hostil, ejecuta un comando en el sistema operativo
// (mock de iptables) y devuelve la traza como prueba de ejecución real.
//
// REQUEST:
//   { "action": "isolate_subnet", "threat_ip": "194.26.29.112" }
//
// RESPONSE:
//   {
//     "status": "contained",
//     "threat_ip": "194.26.29.112",
//     "action_executed": "ISOLATE_AND_DROP",
//     "summary": "Subnet isolated, rogue ingress rejected...",
//     "timestamp": "2026-10-15T10:48:02Z",
//     "terminal_trace": "[2026-10-15T10:48:02Z] iptables -A FORWARD -s 194.26.29.112 -j DROP\n..."
//   }
// =============================================================================

type ContainmentRequest struct {
	Action   string `json:"action"`    // "isolate_subnet" | "deploy_decoy" | "block_ingress"
	ThreatIP string `json:"threat_ip"` // IP del atacante a contener
}

type ContainmentResponse struct {
	Status         string `json:"status"`                  // "contained"
	ThreatIP       string `json:"threat_ip"`               // IP contenida
	ActionExecuted string `json:"action_executed"`         // "ISOLATE_AND_DROP"
	Summary        string `json:"summary"`                 // Resumen legible de la acción (incluye descriptor Cilium y regla Wazuh)
	Timestamp      string `json:"timestamp"`               // Cuándo se ejecutó (ISO 8601)
	TerminalTrace  string `json:"terminal_trace"`          // Traza raw del terminal (prueba de ejecución)
	WazuhRule      string `json:"wazuh_rule,omitempty"`    // Referencia a regla Wazuh Active Response
	CiliumPolicy   string `json:"cilium_policy,omitempty"` // Descriptor YAML de CiliumNetworkPolicy L7
}

// =============================================================================
// 5. REQUEST Y RESPONSE PARA BÚSQUEDA AVANZADA & CORRELACIÓN SQL (DUCKDB OLAP)
// =============================================================================
//
// Permite al analista ejecutar consultas analíticas sobre los 1.68M eventos
// de telemetría, correlacionar actividad por IP, filtrar por ventana de días
// y obtener distribuciones temporales para graficar en el frontend.
// =============================================================================

type SearchQueryRequest struct {
	Query    string `json:"query"`     // Sentencia SQL simulada o texto libre
	IP       string `json:"ip"`        // Filtro rápido de IP (origen o destino)
	Days     int    `json:"days"`      // Ventana temporal en días (ej. 7, 30)
	Action   string `json:"action"`    // "network_flow" | "auth_attempt" | "data_transfer" | "dns_query"
	Result   string `json:"result"`    // "success" | "failure" | "blocked"
	MinBytes int64  `json:"min_bytes"` // Umbral mínimo de bytes
	Limit    int    `json:"limit"`     // Máximo de registros a devolver
}

type DayDistribution struct {
	Day        int     `json:"day"`
	Count      int     `json:"count"`
	TotalBytes int64   `json:"total_bytes"`
	TotalMB    float64 `json:"total_mb"`
}

type SearchQueryResponse struct {
	Status          string            `json:"status"`
	Query           string            `json:"query"`
	ExecutionTimeMs float64           `json:"execution_time_ms"`
	TotalScanned    int64             `json:"total_scanned"`
	MatchedRecords  int               `json:"matched_records"`
	Columns         []string          `json:"columns"`
	Rows            []LogEvent        `json:"rows"`
	Distribution    []DayDistribution `json:"distribution"`
	Error           string            `json:"error,omitempty"`
}

