package main

// =============================================================================
// GENERADOR DE TELEMETRÍA SINTÉTICA — 30 DÍAS DE LOGS DE SEGURIDAD
// =============================================================================
//
// PROPÓSITO:
//   Este ejecutable genera millones de eventos de seguridad sintéticos que
//   simulan 30 días de tráfico de red en una organización empresarial.
//   Los datos generados alimentarán DuckDB para que el frontend pueda
//   hacer consultas analíticas instantáneas con el scrubber de timeline.
//
// CÓMO EJECUTAR:
//   cd api-engine
//   go run ./cmd/generator
//
// QUÉ GENERA:
//   Archivos JSON en api-engine/data/ con el formato:
//     data/day_01.json
//     data/day_02.json
//     ...
//     data/day_30.json
//
// =============================================================================

import (
	"fmt"
	"os"
	// TODO: Descomentar cuando se implemente:
	// "encoding/json"
	// "math/rand"
	// "path/filepath"
	// "time"
)

// =============================================================================
// PASO 1: Definir la estructura de un evento de log
// =============================================================================
//
// Cada evento representa una línea de telemetría de red capturada por un
// sensor de seguridad. Debe coincidir EXACTAMENTE con lo que DuckDB va a
// ingerir y con lo que el frontend espera recibir.
//
// Esquema definido en: .agents/skills/gsec-soc-platform/references/backend-spec.md
// =============================================================================

type LogEvent struct {
	Timestamp string `json:"timestamp"` // Formato ISO 8601 UTC, ej: "2026-10-01T08:14:22Z"
	Day       int    `json:"day"`       // Día de la investigación (1–30)
	SrcIP     string `json:"src_ip"`    // IP origen del tráfico (ej: "10.0.4.15")
	DstIP     string `json:"dst_ip"`    // IP destino del tráfico (ej: "194.26.29.112")
	Bytes     int64  `json:"bytes"`     // Bytes transferidos en este evento
	Action    string `json:"action"`    // Tipo de acción: "network_flow", "auth_attempt", "dns_query"
	Result    string `json:"result"`    // Resultado: "success", "failure", "blocked"
}

// =============================================================================
// PASO 2: Definir los parámetros de generación
// =============================================================================
//
// La narrativa del hackathon exige una historia de 30 días donde:
//
//   - Días 1–11:  Tráfico normal de oficina (línea base)
//                 → ~50,000 eventos/día
//                 → Bytes bajos por evento (100 – 5,000 bytes)
//                 → IPs internas comunicándose entre sí
//
//   - Día 12:     Primera señal de compromiso
//                 → El VPN Gateway (10.0.1.1) empieza a recibir tráfico
//                   sospechoso. Ligero incremento de eventos fallidos.
//
//   - Días 13-14: Escalada gradual
//                 → Incremento progresivo de eventos y tráfico anómalo
//
//   - Día 15:     EVENTO CRÍTICO — Exfiltración masiva Zero-Day
//                 → 150,000+ eventos (3x el volumen normal)
//                 → Eventos con transferencias de MILLONES de bytes
//                   (simulando robo de base de datos completa)
//                 → IP destino hostil: 194.26.29.112 (Sofia, Bulgaria)
//                 → Esto es lo que dispara la "emergency: true" en el frontend
//
//   - Días 16–30: Post-incidente (tráfico reducido tras contención)
//
// =============================================================================

const (
	TotalDays      = 30
	BaselineEvents = 50000  // Eventos por día en condiciones normales
	SurgeDay       = 15     // Día del ataque masivo
	SurgeMultiple  = 3      // Multiplicador de volumen en el día del ataque
	DataDir        = "data" // Directorio de salida para los archivos JSON
)

// IPs internas de la red corporativa simulada
var internalIPs = []string{
	"10.0.1.1",   // VPN Gateway (Edge 01)
	"10.0.2.10",  // Web Application Server
	"10.0.3.5",   // Active Directory / LDAP
	"10.0.4.15",  // GSEC SQL Vault (Base de datos principal)
	"10.0.5.20",  // Servidor de logs / SIEM collector
	"10.0.6.100", // Estación de análisis forense
}

// IPs externas legítimas (tráfico normal)
var legitimateExternalIPs = []string{
	"8.8.8.8",       // DNS público
	"142.250.185.14", // Servicios web legítimos
	"20.190.128.1",  // Servicios cloud corporativos
}

// IPs hostiles (solo aparecen a partir del día 12)
var hostileIPs = []string{
	"194.26.29.112", // Rogue C2 en Sofia, Bulgaria (FlokiNET Bulletproof)
	"187.189.42.10", // Nodo de phishing en CDMX, México
}

func main() {
	fmt.Println("=== GSEC SOC — Generador de Telemetría Sintética ===")
	fmt.Printf("Generando %d días de datos en ./%s/\n", TotalDays, DataDir)

	// =========================================================================
	// PASO 3: Crear el directorio de datos si no existe
	// =========================================================================
	//
	// TODO: Implementar la creación del directorio "data/" usando os.MkdirAll.
	//       Si el directorio ya existe, no debe dar error.
	//
	//   Ejemplo:
	//     err := os.MkdirAll(DataDir, 0755)
	//     if err != nil { log.Fatal("No se pudo crear directorio de datos:", err) }
	//
	// =========================================================================

	if err := os.MkdirAll(DataDir, 0755); err != nil {
		fmt.Fprintf(os.Stderr, "ERROR: No se pudo crear directorio '%s': %v\n", DataDir, err)
		os.Exit(1)
	}

	// =========================================================================
	// PASO 4: Bucle principal — Iterar sobre los 30 días
	// =========================================================================
	//
	// TODO: Para cada día (1 a 30):
	//
	//   a) Calcular cuántos eventos generar para ese día:
	//      - Si day == SurgeDay (15): numEvents = BaselineEvents * SurgeMultiple
	//      - Si day >= 12 && day < 15: numEvents = BaselineEvents + incremento gradual
	//      - Resto: numEvents = BaselineEvents
	//
	//   b) Generar los eventos llamando a una función generateEventsForDay(day, numEvents)
	//      que devuelva un []LogEvent
	//
	//   c) Serializar el slice a JSON y escribirlo en:
	//      data/day_01.json, data/day_02.json, etc.
	//      Usar json.Marshal o json.NewEncoder para escribir directamente al archivo.
	//
	//   d) Imprimir progreso: "Día 15: 150000 eventos generados (SURGE - EXFILTRACIÓN)"
	//
	// =========================================================================

	for day := 1; day <= TotalDays; day++ {
		numEvents := calculateEventCount(day)
		fmt.Printf("  Día %02d: %d eventos", day, numEvents)

		if day == SurgeDay {
			fmt.Print(" [🚨 SURGE — EXFILTRACIÓN ZERO-DAY]")
		} else if day >= 12 && day < SurgeDay {
			fmt.Print(" [⚠️  ESCALADA]")
		}
		fmt.Println()

		// TODO: Implementar aquí:
		//   events := generateEventsForDay(day, numEvents)
		//   writeEventsToJSON(day, events)
	}

	fmt.Println("\n✅ Generación completada. Archivos en ./data/")
	fmt.Println("   Siguiente paso: Ejecutar el servidor con `go run ./cmd/server`")
}

// =============================================================================
// PASO 5: Función para calcular el número de eventos de un día
// =============================================================================
//
// Lógica:
//   - Días 1–11:  Línea base (50,000)
//   - Día 12:     +20% (60,000) — primera anomalía
//   - Día 13:     +50% (75,000) — escalada
//   - Día 14:     +80% (90,000) — pre-ataque
//   - Día 15:     x3   (150,000) — exfiltración masiva
//   - Días 16-30: Línea base (post-contención, tráfico reducido)
//
// =============================================================================

func calculateEventCount(day int) int {
	switch {
	case day == SurgeDay:
		return BaselineEvents * SurgeMultiple
	case day == 14:
		return int(float64(BaselineEvents) * 1.8)
	case day == 13:
		return int(float64(BaselineEvents) * 1.5)
	case day == 12:
		return int(float64(BaselineEvents) * 1.2)
	default:
		return BaselineEvents
	}
}

// =============================================================================
// PASO 6: Función para generar los eventos de un día concreto
// =============================================================================
//
// TODO: Implementar generateEventsForDay(day int, count int) []LogEvent
//
// Lógica que debe seguir:
//
//   Para cada evento:
//     1. Generar un timestamp aleatorio dentro del día correspondiente.
//        Usar time.Date(2026, 10, day, hora, min, seg, 0, time.UTC)
//        donde hora/min/seg son aleatorios.
//
//     2. Elegir IPs origen y destino:
//        - Tráfico normal: srcIP = IP interna aleatoria, dstIP = IP interna o externa legítima
//        - Tráfico malicioso (día >= 12): intercalar eventos donde:
//          srcIP = "10.0.4.15" (SQL Vault) y dstIP = "194.26.29.112" (C2 hostil)
//
//     3. Calcular bytes transferidos:
//        - Normal: rand entre 100 y 5,000 bytes
//        - Día 15 (exfiltración): algunos eventos con 5,000,000 – 50,000,000 bytes
//          (simulando transferencia masiva de datos robados)
//
//     4. Asignar action y result:
//        - Normal: action = "network_flow", result = "success"
//        - Sospechoso: action = "auth_attempt", result = "failure"
//        - Exfiltración: action = "data_transfer", result = "success"
//
// =============================================================================

// func generateEventsForDay(day int, count int) []LogEvent {
// 	events := make([]LogEvent, 0, count)
// 	// ... implementar aquí ...
// 	return events
// }

// =============================================================================
// PASO 7: Función para escribir los eventos a un archivo JSON
// =============================================================================
//
// TODO: Implementar writeEventsToJSON(day int, events []LogEvent) error
//
// Debe:
//   1. Crear/abrir el archivo data/day_XX.json (con formato %02d para el día)
//   2. Usar json.NewEncoder(file).Encode(events) para escribir el array JSON
//   3. Cerrar el archivo correctamente (usar defer file.Close())
//
// Ejemplo de nombre de archivo: "data/day_15.json"
//
// IMPORTANTE: DuckDB lee estos archivos directamente con read_json_auto(),
// por lo que el formato debe ser un array JSON válido: [{...}, {...}, ...]
//
// =============================================================================

// func writeEventsToJSON(day int, events []LogEvent) error {
// 	filename := filepath.Join(DataDir, fmt.Sprintf("day_%02d.json", day))
// 	file, err := os.Create(filename)
// 	if err != nil { return err }
// 	defer file.Close()
// 	return json.NewEncoder(file).Encode(events)
// }
