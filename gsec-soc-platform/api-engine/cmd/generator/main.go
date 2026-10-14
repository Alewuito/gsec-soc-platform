package main

// =============================================================================
// GENERADOR DE TELEMETRÍA SINTÉTICA — 30 DÍAS DE LOGS DE SEGURIDAD
// =============================================================================
//
// PROPÓSITO:
//   Genera archivos JSON en data/day_01.json ... data/day_30.json
//   simulando 30 días de eventos de seguridad corporativos.
//   Utiliza streaming con buffer para generación de alto rendimiento.
//
// =============================================================================

import (
	"bufio"
	"encoding/json"
	"fmt"
	"math/rand"
	"os"
	"path/filepath"
	"time"

	"gsec-soc-platform/api-engine/internal/models"
)

const (
	TotalDays      = 30
	BaselineEvents = 50000
	SurgeDay       = 15
	DataDir        = "data"
)

var internalIPs = []string{
	"10.0.1.1",   // VPN Gateway
	"10.0.2.10",  // Web Server
	"10.0.3.5",   // Active Directory / LDAP
	"10.0.4.15",  // GSEC SQL Vault
	"10.0.5.20",  // SIEM Collector
	"10.0.6.100", // Forensic Workstation
}

var legitimateExternalIPs = []string{
	"8.8.8.8",
	"142.250.185.14",
	"20.190.128.1",
}

const (
	HostileC2IP     = "194.26.29.112"
	HostilePhishIP  = "187.189.42.10"
)

func calculateEventCount(day int) int {
	switch {
	case day == SurgeDay:
		return 154200
	case day == 14:
		return 90000
	case day == 13:
		return 75000
	case day == 12:
		return 60000
	default:
		return BaselineEvents
	}
}

func main() {
	fmt.Println("=== GSEC SOC — Generador de Telemetría Sintética ===")
	fmt.Printf("Generando %d días de telemetría en ./%s/\n", TotalDays, DataDir)

	if err := os.MkdirAll(DataDir, 0755); err != nil {
		fmt.Fprintf(os.Stderr, "ERROR: No se pudo crear directorio '%s': %v\n", DataDir, err)
		os.Exit(1)
	}

	rng := rand.New(rand.NewSource(42)) // Semilla fija para reproducibilidad
	startTime := time.Now()

	for day := 1; day <= TotalDays; day++ {
		numEvents := calculateEventCount(day)
		fmt.Printf("  Generando Día %02d (%d eventos)...", day, numEvents)

		events := generateEventsForDay(day, numEvents, rng)
		if err := writeEventsToJSON(day, events); err != nil {
			fmt.Printf(" ❌ ERROR: %v\n", err)
			os.Exit(1)
		}

		if day == SurgeDay {
			fmt.Println(" [🚨 SURGE — EXFILTRACIÓN ZERO-DAY 4.8 GB]")
		} else if day >= 12 && day < SurgeDay {
			fmt.Println(" [⚠️  ESCALADA Y MOVIMIENTO LATERAL]")
		} else {
			fmt.Println(" [✅ NOMINAL]")
		}
	}

	fmt.Printf("\n✨ Generación completada con éxito en %v. Archivos listos en ./%s/\n",
		time.Since(startTime).Round(time.Millisecond), DataDir)
}

func generateEventsForDay(day int, count int, rng *rand.Rand) []models.LogEvent {
	events := make([]models.LogEvent, count)

	var targetFailedLogins int
	var exfilEventsCount int
	var exfilBytesPerEvent int64

	switch {
	case day == SurgeDay:
		targetFailedLogins = 1420
		exfilEventsCount = 120
		exfilBytesPerEvent = 38000000 // ~38MB por evento de exfiltración masiva
	case day == 14:
		targetFailedLogins = 850
		exfilEventsCount = 20
		exfilBytesPerEvent = 25000000
	case day == 13:
		targetFailedLogins = 420
		exfilEventsCount = 5
		exfilBytesPerEvent = 10000000
	case day == 12:
		targetFailedLogins = 180
		exfilEventsCount = 0
		exfilBytesPerEvent = 0
	default:
		targetFailedLogins = 20 + rng.Intn(10)
		exfilEventsCount = 0
		exfilBytesPerEvent = 0
	}

	for i := 0; i < count; i++ {
		hour := rng.Intn(24)
		min := rng.Intn(60)
		sec := rng.Intn(60)
		ts := fmt.Sprintf("2026-10-%02dT%02d:%02d:%02dZ", day, hour, min, sec)

		// 1. Inyectar eventos de exfiltración
		if i < exfilEventsCount {
			events[i] = models.LogEvent{
				Timestamp: ts,
				Day:       day,
				SrcIP:     "10.0.4.15", // SQL Vault
				DstIP:     HostileC2IP, // Rogue C2 Sofia
				Bytes:     exfilBytesPerEvent + int64(rng.Intn(5000000)),
				Action:    "data_transfer",
				Result:    "success",
			}
			continue
		}

		// 2. Inyectar intentos de autenticación fallidos (Credential spray / brute force)
		if i < exfilEventsCount+targetFailedLogins {
			src := "10.0.1.1"
			dst := "10.0.3.5"
			if day < 12 {
				src = internalIPs[rng.Intn(len(internalIPs))]
				dst = internalIPs[rng.Intn(len(internalIPs))]
			}
			events[i] = models.LogEvent{
				Timestamp: ts,
				Day:       day,
				SrcIP:     src,
				DstIP:     dst,
				Bytes:     int64(256 + rng.Intn(512)),
				Action:    "auth_attempt",
				Result:    "failure",
			}
			continue
		}

		// 3. Tráfico de movimiento lateral SMB (días 12 a 14)
		if day >= 12 && day < SurgeDay && i%20 == 0 {
			events[i] = models.LogEvent{
				Timestamp: ts,
				Day:       day,
				SrcIP:     "10.0.1.1",
				DstIP:     "10.0.4.15",
				Bytes:     int64(4096 + rng.Intn(16384)),
				Action:    "network_flow",
				Result:    "success",
			}
			continue
		}

		// 4. Tráfico de fondo nominal
		src := internalIPs[rng.Intn(len(internalIPs))]
		var dst string
		if rng.Float64() < 0.75 {
			dst = internalIPs[rng.Intn(len(internalIPs))]
		} else {
			dst = legitimateExternalIPs[rng.Intn(len(legitimateExternalIPs))]
		}

		action := "network_flow"
		if rng.Float64() < 0.15 {
			action = "dns_query"
		} else if rng.Float64() < 0.05 {
			action = "auth_attempt"
		}

		bytesTransferred := int64(200 + rng.Intn(8000))
		result := "success"
		if rng.Float64() < 0.01 {
			result = "blocked"
		}

		events[i] = models.LogEvent{
			Timestamp: ts,
			Day:       day,
			SrcIP:     src,
			DstIP:     dst,
			Bytes:     bytesTransferred,
			Action:    action,
			Result:    result,
		}
	}

	return events
}

func writeEventsToJSON(day int, events []models.LogEvent) error {
	filename := filepath.Join(DataDir, fmt.Sprintf("day_%02d.json", day))
	file, err := os.Create(filename)
	if err != nil {
		return err
	}
	defer file.Close()

	bw := bufio.NewWriterSize(file, 64*1024)
	encoder := json.NewEncoder(bw)
	if err := encoder.Encode(events); err != nil {
		return err
	}
	return bw.Flush()
}
