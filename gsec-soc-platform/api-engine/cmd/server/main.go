package main

// =============================================================================
// SERVIDOR REST API — FIBER HTTP (NODO 1 + NODO 2)
// =============================================================================
//
// PROPÓSITO:
//   Este es el punto de entrada principal del backend. Levanta un servidor HTTP
//   usando Fiber (framework de alto rendimiento para Go, similar a Express.js)
//   que expone 3 endpoints REST consumidos por el frontend React (tactical-ui).
//
// CÓMO EJECUTAR:
//   cd api-engine
//   go run ./cmd/server
//
// REQUISITOS PREVIOS:
//   1. Haber ejecutado el generador: go run ./cmd/generator
//      (para que existan los archivos data/day_*.json)
//   2. Tener CGO habilitado y GCC en PATH (para DuckDB)
//
// ENDPOINTS QUE DEBE SERVIR:
//   GET  /api/telemetry?day={1-30}   → Métricas agregadas del día (Nodo 1)
//   GET  /api/topology?day={1-30}    → Grafo de red dinámico del día (Nodo 2)
//   POST /api/containment            → Ejecutar contención activa (Nodo 2)
//
// CONTRATO API COMPLETO:
//   Ver .agents/skills/gsec-soc-platform/references/api-contracts.md
//
// PUERTO POR DEFECTO: 8080
//   El frontend React se conectará a http://localhost:8080/api/...
//
// =============================================================================

import (
	"fmt"
	"os"
	// TODO: Descomentar cuando se implemente:
	// "log"
	// "github.com/gofiber/fiber/v2"
	// "github.com/gofiber/fiber/v2/middleware/cors"
	// "gsec-soc-platform/api-engine/internal/database"
	// "gsec-soc-platform/api-engine/internal/models"
	// "gsec-soc-platform/api-engine/internal/threats"
	// "gsec-soc-platform/api-engine/internal/defense"
)

const (
	ServerPort = ":8080"
	DBPath     = "data/gsec_telemetry.duckdb" // Ruta al archivo DuckDB (se crea automáticamente)
)

func main() {
	fmt.Println("=== GSEC SOC — API Engine v1.0 ===")

	// =========================================================================
	// PASO 1: Inicializar la base de datos DuckDB
	// =========================================================================
	//
	// TODO: Llamar a database.InitDuckDB(DBPath) para:
	//   a) Abrir/crear la base de datos DuckDB en la ruta especificada
	//   b) Ingerir todos los archivos JSON de data/day_*.json en una tabla "events"
	//   c) Crear el índice sobre la columna "day" para consultas instantáneas
	//
	// Ejemplo:
	//   db, err := database.InitDuckDB(DBPath)
	//   if err != nil {
	//       log.Fatalf("❌ Error inicializando DuckDB: %v", err)
	//   }
	//   defer db.Close()
	//   fmt.Println("✅ DuckDB inicializado. Datos ingeridos y indexados.")
	//
	// =========================================================================

	fmt.Println("⏳ Inicializando DuckDB...")
	fmt.Println("   (TODO: Conectar con internal/database/duckdb.go)")

	// =========================================================================
	// PASO 2: Crear la instancia de Fiber con configuración corporativa
	// =========================================================================
	//
	// TODO: Crear la app de Fiber con configuración personalizada:
	//
	//   app := fiber.New(fiber.Config{
	//       AppName:      "GSEC SOC API Engine v1.0",
	//       ServerHeader: "GSEC-Tactical",
	//   })
	//
	// Configurar CORS para permitir peticiones del frontend React:
	//   app.Use(cors.New(cors.Config{
	//       AllowOrigins: "http://localhost:5173, http://localhost:4173",
	//       AllowHeaders: "Origin, Content-Type, Accept",
	//       AllowMethods: "GET, POST, OPTIONS",
	//   }))
	//
	// NOTA: Vite (frontend) corre en :5173 en dev y :4173 en preview.
	//       Ambos deben estar permitidos en CORS.
	//
	// =========================================================================

	fmt.Println("⏳ Configurando Fiber HTTP...")
	fmt.Println("   (TODO: Crear app Fiber + middleware CORS)")

	// =========================================================================
	// PASO 3: Registrar el endpoint GET /api/telemetry
	// =========================================================================
	//
	// TODO: Implementar la ruta:
	//
	//   app.Get("/api/telemetry", func(c *fiber.Ctx) error {
	//       // 1. Extraer el parámetro "day" de la query string
	//       day := c.QueryInt("day", 1)
	//
	//       // 2. Validar que day esté entre 1 y 30
	//       if day < 1 || day > 30 {
	//           return c.Status(400).JSON(fiber.Map{"error": "day must be between 1 and 30"})
	//       }
	//
	//       // 3. Consultar DuckDB para obtener las métricas agregadas del día:
	//       //    - Total de eventos
	//       //    - Suma total de bytes transferidos (convertir a MB)
	//       //    - Conteo de intentos de login fallidos
	//       //    Usar: database.QueryTelemetryByDay(db, day)
	//
	//       // 4. Determinar el estado y las anomalías con la lógica de amenazas:
	//       //    Usar: threats.EvaluateDay(day)
	//       //    Esto devuelve el status ("NOMINAL", "COMPROMISED", "CRITICAL_EXFILTRATION"),
	//       //    el flag emergency (bool), y la lista de anomalías MITRE
	//
	//       // 5. Construir y devolver la respuesta JSON conforme al contrato:
	//       //    return c.JSON(models.TelemetryResponse{ ... })
	//       //
	//       //    El formato exacto está en: api-contracts.md → Sección 1
	//   })
	//
	// =========================================================================

	fmt.Println("📡 Ruta registrada: GET /api/telemetry?day={1-30}")

	// =========================================================================
	// PASO 4: Registrar el endpoint GET /api/topology
	// =========================================================================
	//
	// TODO: Implementar la ruta:
	//
	//   app.Get("/api/topology", func(c *fiber.Ctx) error {
	//       // 1. Extraer y validar "day" (igual que en telemetry)
	//
	//       // 2. Llamar a threats.BuildTopology(day) para obtener:
	//       //    - Los nodos de red (VPN Gateway, SQL Vault, Web Server, etc.)
	//       //    - Las aristas (conexiones entre nodos)
	//       //    - El estado de cada nodo según el día:
	//       //      * day < 12: todos "secure" (verde)
	//       //      * day 12-14: VPN Gateway "compromised" (rojo), arista lateral
	//       //      * day >= 15: SQL Vault también "compromised", arista púrpura
	//       //                   hacia IP hostil externa (194.26.29.112)
	//
	//       // 3. Devolver el JSON conforme al contrato:
	//       //    return c.JSON(models.TopologyResponse{ ... })
	//       //
	//       //    El formato exacto está en: api-contracts.md → Sección 2
	//   })
	//
	// =========================================================================

	fmt.Println("📡 Ruta registrada: GET /api/topology?day={1-30}")

	// =========================================================================
	// PASO 5: Registrar el endpoint POST /api/containment
	// =========================================================================
	//
	// TODO: Implementar la ruta:
	//
	//   app.Post("/api/containment", func(c *fiber.Ctx) error {
	//       // 1. Parsear el body JSON con la petición de contención:
	//       //    var req models.ContainmentRequest
	//       //    if err := c.BodyParser(&req); err != nil {
	//       //        return c.Status(400).JSON(fiber.Map{"error": "invalid request body"})
	//       //    }
	//
	//       // 2. Ejecutar la contención activa llamando a:
	//       //    trace, err := defense.ExecuteContainment(req.ThreatIP)
	//       //    Esto escribe reglas iptables simuladas en fw_rules.mock.log
	//       //    y devuelve la traza del terminal como prueba
	//
	//       // 3. Devolver la respuesta con la traza de ejecución:
	//       //    return c.JSON(models.ContainmentResponse{
	//       //        Status:         "contained",
	//       //        ThreatIP:       req.ThreatIP,
	//       //        ActionExecuted: "ISOLATE_AND_DROP",
	//       //        Summary:        "Subnet isolated, rogue ingress rejected...",
	//       //        Timestamp:      time.Now().UTC().Format(time.RFC3339),
	//       //        TerminalTrace:  trace,
	//       //    })
	//       //
	//       //    El formato exacto está en: api-contracts.md → Sección 3
	//   })
	//
	// =========================================================================

	fmt.Println("📡 Ruta registrada: POST /api/containment")

	// =========================================================================
	// PASO 6: Arrancar el servidor
	// =========================================================================
	//
	// TODO: Lanzar el servidor Fiber:
	//
	//   fmt.Printf("\n🚀 GSEC SOC API Engine escuchando en http://localhost%s\n", ServerPort)
	//   if err := app.Listen(ServerPort); err != nil {
	//       log.Fatalf("❌ Error arrancando servidor: %v", err)
	//   }
	//
	// =========================================================================

	fmt.Printf("\n🚀 Servidor configurado para puerto %s\n", ServerPort)
	fmt.Println("   (TODO: Descomentar app.Listen() cuando Fiber esté integrado)")
	fmt.Println("\n⚠️  Este es un esqueleto. Implementar los TODOs para activar el servidor.")

	// Evitar warning de "os" no usado (eliminar cuando se implementen los TODOs)
	_ = os.Getenv("CGO_ENABLED")
}
