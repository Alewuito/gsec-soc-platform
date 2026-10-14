package main

import (
	"bytes"
	"encoding/json"
	"io"
	"net/http/httptest"
	"os"
	"strings"
	"testing"

	"github.com/gofiber/fiber/v2"
	"github.com/gofiber/fiber/v2/middleware/cors"

	"gsec-soc-platform/api-engine/internal/database"
	"gsec-soc-platform/api-engine/internal/defense"
	"gsec-soc-platform/api-engine/internal/models"
	"gsec-soc-platform/api-engine/internal/threats"
)

func setupTestApp(t *testing.T) (*fiber.App, *database.DB) {
	db, err := database.InitDuckDB("data/test.duckdb")
	if err != nil {
		t.Fatalf("InitDuckDB failed: %v", err)
	}

	app := fiber.New()
	app.Use(cors.New(cors.Config{
		AllowOrigins: "http://localhost:5173, http://localhost:4173",
	}))

	app.Get("/api/telemetry", func(c *fiber.Ctx) error {
		day := c.QueryInt("day", 0)
		if day < 1 || day > 30 {
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
				"error": "day must be between 1 and 30",
			})
		}

		totalEvents, totalBytesMB, failedLogins, err := database.QueryTelemetryByDay(db, day)
		if err != nil {
			return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
		}

		status, emergency, anomalies := threats.EvaluateDay(day)
		compromisedEntities := 0
		if day >= 15 {
			compromisedEntities = 3
		} else if day >= 12 {
			compromisedEntities = 1
		}

		return c.JSON(models.TelemetryResponse{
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
		})
	})

	app.Get("/api/topology", func(c *fiber.Ctx) error {
		day := c.QueryInt("day", 0)
		if day < 1 || day > 30 {
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
				"error": "day must be between 1 and 30",
			})
		}

		return c.JSON(threats.BuildTopology(day))
	})

	app.Post("/api/containment", func(c *fiber.Ctx) error {
		var req models.ContainmentRequest
		if err := c.BodyParser(&req); err != nil {
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": err.Error()})
		}

		if req.ThreatIP == "" {
			req.ThreatIP = "194.26.29.112"
		}

		trace, err := defense.ExecuteContainment(req.ThreatIP)
		if err != nil {
			return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
		}

		return c.JSON(models.ContainmentResponse{
			Status:         "contained",
			ThreatIP:       req.ThreatIP,
			ActionExecuted: "ISOLATE_AND_DROP",
			Summary:        "Subnet isolated, rogue ingress rejected, honeypot rerouted via mock iptables.",
			Timestamp:      "2026-10-15T10:48:02Z",
			TerminalTrace:  trace,
		})
	})

	return app, db
}

func TestTelemetryEndpointDay15(t *testing.T) {
	app, db := setupTestApp(t)
	defer db.Close()

	req := httptest.NewRequest("GET", "/api/telemetry?day=15", nil)
	resp, err := app.Test(req, -1)
	if err != nil {
		t.Fatalf("Request failed: %v", err)
	}

	if resp.StatusCode != fiber.StatusOK {
		t.Fatalf("Expected status 200, got %d", resp.StatusCode)
	}

	body, _ := io.ReadAll(resp.Body)
	var telemetry models.TelemetryResponse
	if err := json.Unmarshal(body, &telemetry); err != nil {
		t.Fatalf("Failed to unmarshal JSON: %v", err)
	}

	if telemetry.Day != 15 {
		t.Errorf("Expected day 15, got %d", telemetry.Day)
	}
	if telemetry.Status != "CRITICAL_EXFILTRATION" {
		t.Errorf("Expected CRITICAL_EXFILTRATION, got %s", telemetry.Status)
	}
	if !telemetry.Emergency {
		t.Errorf("Expected emergency to be true on day 15")
	}
	if telemetry.TotalEvents < 150000 {
		t.Errorf("Expected >= 150000 events, got %d", telemetry.TotalEvents)
	}
	if telemetry.Metrics.OutboundBandwidthMB < 4000 {
		t.Errorf("Expected outbound bandwidth >= 4000 MB, got %f", telemetry.Metrics.OutboundBandwidthMB)
	}
	if telemetry.Metrics.FailedLogins < 1000 {
		t.Errorf("Expected failed logins >= 1000, got %d", telemetry.Metrics.FailedLogins)
	}
	if telemetry.Metrics.CompromisedEntities != 3 {
		t.Errorf("Expected 3 compromised entities, got %d", telemetry.Metrics.CompromisedEntities)
	}
	if len(telemetry.Anomalies) == 0 {
		t.Fatalf("Expected anomalies on day 15, got 0")
	}

	zeroDayFound := false
	for _, a := range telemetry.Anomalies {
		if a.AnomalyType == "ZERO_DAY_DB_EXFIL" {
			zeroDayFound = true
			if a.TargetIP != "194.26.29.112" {
				t.Errorf("Expected target IP 194.26.29.112, got %s", a.TargetIP)
			}
			if a.Severity != "CRITICAL" {
				t.Errorf("Expected CRITICAL severity, got %s", a.Severity)
			}
		}
	}
	if !zeroDayFound {
		t.Errorf("ZERO_DAY_DB_EXFIL anomaly not found")
	}
}

func TestTelemetryEndpointNominal(t *testing.T) {
	app, db := setupTestApp(t)
	defer db.Close()

	req := httptest.NewRequest("GET", "/api/telemetry?day=5", nil)
	resp, _ := app.Test(req, -1)

	if resp.StatusCode != fiber.StatusOK {
		t.Fatalf("Expected 200, got %d", resp.StatusCode)
	}

	body, _ := io.ReadAll(resp.Body)
	var telemetry models.TelemetryResponse
	json.Unmarshal(body, &telemetry)

	if telemetry.Status != "NOMINAL" {
		t.Errorf("Expected NOMINAL, got %s", telemetry.Status)
	}
	if telemetry.Emergency {
		t.Errorf("Expected emergency = false on day 5")
	}
	if len(telemetry.Anomalies) != 0 {
		t.Errorf("Expected 0 anomalies on day 5, got %d", len(telemetry.Anomalies))
	}
}

func TestTelemetryInvalidDay(t *testing.T) {
	app, db := setupTestApp(t)
	defer db.Close()

	req := httptest.NewRequest("GET", "/api/telemetry?day=40", nil)
	resp, _ := app.Test(req, -1)
	if resp.StatusCode != fiber.StatusBadRequest {
		t.Errorf("Expected 400 for day 40, got %d", resp.StatusCode)
	}
}

func TestTopologyEndpointDay15(t *testing.T) {
	app, db := setupTestApp(t)
	defer db.Close()

	req := httptest.NewRequest("GET", "/api/topology?day=15", nil)
	resp, _ := app.Test(req, -1)

	if resp.StatusCode != fiber.StatusOK {
		t.Fatalf("Expected 200, got %d", resp.StatusCode)
	}

	body, _ := io.ReadAll(resp.Body)
	var topo models.TopologyResponse
	json.Unmarshal(body, &topo)

	if topo.Day != 15 {
		t.Errorf("Expected day 15, got %d", topo.Day)
	}

	// Verify hostile C2 node presence
	c2Found := false
	for _, n := range topo.Nodes {
		if n.ID == "node-rogue-c2" {
			c2Found = true
			if n.Status != "hostile" {
				t.Errorf("Expected node-rogue-c2 status 'hostile', got '%s'", n.Status)
			}
			if n.IP != "194.26.29.112" {
				t.Errorf("Expected IP '194.26.29.112', got '%s'", n.IP)
			}
		}
	}
	if !c2Found {
		t.Errorf("Expected node-rogue-c2 in topology on day 15")
	}

	// Verify exfiltration edge
	exfilFound := false
	for _, e := range topo.Edges {
		if e.ID == "edge-db-c2" {
			exfilFound = true
			if !e.Animated {
				t.Errorf("Expected edge-db-c2 to be animated")
			}
			if e.Color != "#A855F7" {
				t.Errorf("Expected edge color #A855F7, got %s", e.Color)
			}
		}
	}
	if !exfilFound {
		t.Errorf("Expected edge-db-c2 in topology on day 15")
	}
}

func TestTopologyNominal(t *testing.T) {
	app, db := setupTestApp(t)
	defer db.Close()

	req := httptest.NewRequest("GET", "/api/topology?day=3", nil)
	resp, _ := app.Test(req, -1)

	body, _ := io.ReadAll(resp.Body)
	var topo models.TopologyResponse
	json.Unmarshal(body, &topo)

	for _, n := range topo.Nodes {
		if n.Status != "secure" {
			t.Errorf("Expected secure node on day 3, got %s for %s", n.Status, n.ID)
		}
	}
}

func TestContainmentEndpoint(t *testing.T) {
	app, db := setupTestApp(t)
	defer db.Close()

	payload := `{"action":"isolate_subnet","threat_ip":"194.26.29.112"}`
	req := httptest.NewRequest("POST", "/api/containment", bytes.NewBufferString(payload))
	req.Header.Set("Content-Type", "application/json")

	resp, err := app.Test(req, -1)
	if err != nil {
		t.Fatalf("Containment request failed: %v", err)
	}

	if resp.StatusCode != fiber.StatusOK {
		t.Fatalf("Expected 200, got %d", resp.StatusCode)
	}

	body, _ := io.ReadAll(resp.Body)
	var cont models.ContainmentResponse
	if err := json.Unmarshal(body, &cont); err != nil {
		t.Fatalf("Failed unmarshaling containment JSON: %v", err)
	}

	if cont.Status != "contained" {
		t.Errorf("Expected contained, got %s", cont.Status)
	}
	if cont.ThreatIP != "194.26.29.112" {
		t.Errorf("Expected 194.26.29.112, got %s", cont.ThreatIP)
	}
	if cont.ActionExecuted != "ISOLATE_AND_DROP" {
		t.Errorf("Expected ISOLATE_AND_DROP, got %s", cont.ActionExecuted)
	}
	if !strings.Contains(cont.TerminalTrace, "iptables -A FORWARD -s 194.26.29.112 -j DROP") {
		t.Errorf("Terminal trace missing forward drop rule")
	}
	if !strings.Contains(cont.TerminalTrace, "RULE PERSISTED TO /etc/iptables/rules.v4") {
		t.Errorf("Terminal trace missing persistence line")
	}

	// Verify file was written to disk
	logData, err := os.ReadFile(defense.MockLogFile)
	if err != nil {
		t.Fatalf("Could not read fw_rules.mock.log: %v", err)
	}
	if !strings.Contains(string(logData), "194.26.29.112") {
		t.Errorf("fw_rules.mock.log does not contain threat IP")
	}
}
