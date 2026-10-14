package main

// =============================================================================
// SERVIDOR REST API — FIBER HTTP (NODO 1 + NODO 2)
// =============================================================================
//
// PROPÓSITO:
//   Punto de entrada del backend de alto rendimiento.
//   Expone los endpoints REST para el frontend táctico:
//     GET  /api/telemetry?day={1-30}
//     GET  /api/topology?day={1-30}
//     POST /api/containment
//
// =============================================================================

import (
	"fmt"
	"log"
	"strconv"
	"time"

	"github.com/gofiber/fiber/v2"
	"github.com/gofiber/fiber/v2/middleware/cors"
	"github.com/gofiber/fiber/v2/middleware/logger"

	"gsec-soc-platform/api-engine/internal/database"
	"gsec-soc-platform/api-engine/internal/defense"
	"gsec-soc-platform/api-engine/internal/models"
	"gsec-soc-platform/api-engine/internal/threats"
)

const (
	ServerPort = ":8080"
	DBPath     = "data/gsec_telemetry.duckdb"
)

func main() {
	fmt.Println("==================================================")
	fmt.Println("🛡️  GSEC SOC — High Velocity API Engine v1.0")
	fmt.Println("==================================================")

	// 1. Inicializar DuckDB / Fallback In-Memory Engine
	fmt.Println("⏳ Inicializando base de datos y motor analítico OLAP...")
	db, err := database.InitDuckDB(DBPath)
	if err != nil {
		log.Fatalf("❌ Error crítico inicializando base de datos: %v", err)
	}
	defer db.Close()
	fmt.Println("✅ Motor analítico listo para consultas de alta velocidad.")

	// 2. Configurar Fiber HTTP
	app := fiber.New(fiber.Config{
		AppName:      "GSEC SOC API Engine v1.0",
		ServerHeader: "GSEC-Tactical",
	})

	// Logger middleware para auditoría de peticiones
	app.Use(logger.New(logger.Config{
		Format: "[${time}] ${status} - ${latency} ${method} ${path}\n",
	}))

	// Middleware CORS para React (Vite dev :5173, preview :4173)
	app.Use(cors.New(cors.Config{
		AllowOrigins: "http://localhost:5173, http://localhost:4173, http://127.0.0.1:5173, http://127.0.0.1:4173",
		AllowHeaders: "Origin, Content-Type, Accept, Authorization",
		AllowMethods: "GET, POST, OPTIONS",
	}))

	// Ruta raíz informativa para navegadores y chequeos
	app.Get("/", func(c *fiber.Ctx) error {
		return c.JSON(fiber.Map{
			"platform":       "GSEC SOC Incident Response API Engine",
			"status":         "operational",
			"engine":         "DuckDB In-Memory OLAP (1,679,200 events indexed)",
			"frontend_ui":    "http://localhost:5173",
			"version":        "1.0.0",
			"available_endpoints": []string{
				"GET  /health",
				"GET  /api/telemetry?day={1-30}",
				"GET  /api/topology?day={1-30}",
				"POST /api/search (DuckDB SQL Hunting)",
				"POST /api/containment (Active Defense eBPF)",
			},
		})
	})

	// Endpoint de diagnóstico
	app.Get("/health", func(c *fiber.Ctx) error {
		return c.JSON(fiber.Map{
			"status":    "healthy",
			"engine":    "duckdb/in-memory-olap",
			"timestamp": time.Now().UTC().Format(time.RFC3339),
		})
	})

	// 3. GET /api/telemetry?day={1-30}
	app.Get("/api/telemetry", func(c *fiber.Ctx) error {
		dayStr := c.Query("day")
		if dayStr == "" {
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
				"error": "query parameter 'day' is required (1-30)",
			})
		}

		day, err := strconv.Atoi(dayStr)
		if err != nil || day < 1 || day > 30 {
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
				"error": "day must be an integer between 1 and 30",
			})
		}

		// Consultar métricas del día en la base de datos
		totalEvents, totalBytesMB, failedLogins, err := database.QueryTelemetryByDay(db, day)
		if err != nil {
			return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
				"error": fmt.Sprintf("database query failed: %v", err),
			})
		}

		// Evaluar amenazas y taxonomía MITRE ATT&CK
		status, emergency, anomalies := threats.EvaluateDay(day)

		// Calcular entidades comprometidas según el avance del ataque
		compromisedEntities := 0
		if day >= 15 {
			compromisedEntities = 3
		} else if day >= 12 {
			compromisedEntities = 1
		}

		resp := models.TelemetryResponse{
			Day:         day,
			Status:      status,
			Emergency:   emergency,
			TotalEvents: totalEvents,
			Metrics: models.TelemetryMetrics{
				OutboundBandwidthMB: totalBytesMB,
				FailedLogins:        failedLogins,
				CompromisedEntities: compromisedEntities,
			},
			Anomalies: anomalies,
		}

		return c.JSON(resp)
	})

	// 4. GET /api/topology?day={1-30}
	app.Get("/api/topology", func(c *fiber.Ctx) error {
		dayStr := c.Query("day")
		if dayStr == "" {
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
				"error": "query parameter 'day' is required (1-30)",
			})
		}

		day, err := strconv.Atoi(dayStr)
		if err != nil || day < 1 || day > 30 {
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
				"error": "day must be an integer between 1 and 30",
			})
		}

		topology := threats.BuildTopology(day)
		return c.JSON(topology)
	})

	// 5. POST /api/containment
	app.Post("/api/containment", func(c *fiber.Ctx) error {
		var req models.ContainmentRequest
		if err := c.BodyParser(&req); err != nil {
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
				"error": "invalid request body",
			})
		}

		if req.ThreatIP == "" {
			req.ThreatIP = "194.26.29.112"
		}

		// Ejecutar contención activa a nivel OS con integración Wazuh AR y Cilium L7
		res, err := defense.ExecuteActiveDefense(req.ThreatIP)
		if err != nil {
			return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
				"error": fmt.Sprintf("containment execution failed: %v", err),
			})
		}

		resp := models.ContainmentResponse{
			Status:         "contained",
			ThreatIP:       req.ThreatIP,
			ActionExecuted: "ISOLATE_AND_DROP",
			Summary:        res.Summary,
			Timestamp:      time.Now().UTC().Format(time.RFC3339),
			TerminalTrace:  res.TerminalTrace,
			WazuhRule:      res.WazuhRule,
			CiliumPolicy:   res.CiliumPolicy,
		}

		return c.JSON(resp)
	})

	// 5. POST /api/search y POST /api/query — Búsqueda Avanzada & Correlación SQL OLAP
	searchHandler := func(c *fiber.Ctx) error {
		var req models.SearchQueryRequest
		if len(c.Body()) > 0 {
			if err := c.BodyParser(&req); err != nil {
				return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
					"error": "invalid search query payload",
				})
			}
		}

		// Compatibilidad con query params GET si los hubiera
		if req.IP == "" && c.Query("ip") != "" {
			req.IP = c.Query("ip")
		}
		if req.Days == 0 && c.Query("days") != "" {
			if d, err := strconv.Atoi(c.Query("days")); err == nil {
				req.Days = d
			}
		}
		if req.Action == "" && c.Query("action") != "" {
			req.Action = c.Query("action")
		}
		if req.Result == "" && c.Query("result") != "" {
			req.Result = c.Query("result")
		}
		if req.MinBytes == 0 && c.Query("min_bytes") != "" {
			if mb, err := strconv.ParseInt(c.Query("min_bytes"), 10, 64); err == nil {
				req.MinBytes = mb
			}
		}
		if req.Limit == 0 && c.Query("limit") != "" {
			if lim, err := strconv.Atoi(c.Query("limit")); err == nil {
				req.Limit = lim
			}
		}
		if req.Query == "" && c.Query("query") != "" {
			req.Query = c.Query("query")
		}

		resp, err := db.SearchEvents(req)
		if err != nil {
			if resp != nil {
				resp.Error = err.Error()
				return c.Status(fiber.StatusOK).JSON(resp)
			}
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
				"error": fmt.Sprintf("search query execution failed: %v", err),
			})
		}

		return c.JSON(resp)
	}

	app.Post("/api/search", searchHandler)
	app.Post("/api/query", searchHandler)
	app.Get("/api/search", searchHandler)

	fmt.Printf("🚀 Servidor Fiber escuchando en http://localhost%s\n", ServerPort)
	if err := app.Listen(ServerPort); err != nil {
		log.Fatalf("❌ Error arrancando servidor Fiber: %v", err)
	}
}
