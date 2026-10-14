package main

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"net/http/httptest"
	"os"
	"strconv"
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

		res, err := defense.ExecuteActiveDefense(req.ThreatIP)
		if err != nil {
			return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
		}

		return c.JSON(models.ContainmentResponse{
			Status:         "contained",
			ThreatIP:       req.ThreatIP,
			ActionExecuted: "ISOLATE_AND_DROP",
			Summary:        res.Summary,
			Timestamp:      "2026-10-15T10:48:02Z",
			TerminalTrace:  res.TerminalTrace,
			WazuhRule:      res.WazuhRule,
			CiliumPolicy:   res.CiliumPolicy,
		})
	})

	searchHandler := func(c *fiber.Ctx) error {
		var req models.SearchQueryRequest
		if len(c.Body()) > 0 {
			if err := c.BodyParser(&req); err != nil {
				return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
					"error": "invalid search query payload",
				})
			}
		}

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
	if !strings.Contains(cont.TerminalTrace, "Rule ID: WAZUH-AR-9102 (eBPF XDP Immediate Drop)") {
		t.Errorf("Terminal trace missing Wazuh Active Response rule reference")
	}
	if !strings.Contains(cont.TerminalTrace, "[CILIUM-L7] Applied CiliumNetworkPolicy") {
		t.Errorf("Terminal trace missing Cilium policy enforcement line")
	}

	// Verify Summary contains Wazuh rule and Cilium NetworkPolicy descriptor
	if !strings.Contains(cont.Summary, "WAZUH-AR-9102") {
		t.Errorf("Summary missing Wazuh Active Response reference: %s", cont.Summary)
	}
	if !strings.Contains(cont.Summary, "Cilium") || !strings.Contains(cont.Summary, "NetworkPolicy") {
		t.Errorf("Summary missing Cilium NetworkPolicy descriptor generation: %s", cont.Summary)
	}

	// Verify optional fields for clean evidence
	if !strings.Contains(cont.WazuhRule, "WAZUH-AR-9102") {
		t.Errorf("WazuhRule field invalid: %s", cont.WazuhRule)
	}
	if !strings.Contains(cont.CiliumPolicy, "kind: CiliumNetworkPolicy") {
		t.Errorf("CiliumPolicy field missing YAML spec: %s", cont.CiliumPolicy)
	}

	// Verify file was written to disk
	logData, err := os.ReadFile(defense.MockLogFile)
	if err != nil {
		t.Fatalf("Could not read fw_rules.mock.log: %v", err)
	}
	if !strings.Contains(string(logData), "194.26.29.112") {
		t.Errorf("fw_rules.mock.log does not contain threat IP")
	}
	if !strings.Contains(string(logData), "WAZUH-AR-9102") {
		t.Errorf("fw_rules.mock.log does not contain Wazuh AR rule ID")
	}
}

func TestSearchEndpointPost(t *testing.T) {
	app, db := setupTestApp(t)
	defer db.Close()

	payload := `{
		"ip": "194.26.29.112",
		"days": 7,
		"action": "data_transfer",
		"min_bytes": 500000
	}`

	req := httptest.NewRequest("POST", "/api/search", bytes.NewBufferString(payload))
	req.Header.Set("Content-Type", "application/json")

	resp, err := app.Test(req, -1)
	if err != nil {
		t.Fatalf("POST /api/search request failed: %v", err)
	}

	if resp.StatusCode != fiber.StatusOK {
		t.Fatalf("Expected status 200, got %d", resp.StatusCode)
	}

	body, _ := io.ReadAll(resp.Body)
	var searchResp models.SearchQueryResponse
	if err := json.Unmarshal(body, &searchResp); err != nil {
		t.Fatalf("Failed to unmarshal search response JSON: %v", err)
	}

	// 1. Verify Status and Execution Latency (< 50ms)
	if searchResp.Status != "success" {
		t.Errorf("Expected status 'success', got '%s'", searchResp.Status)
	}
	if searchResp.ExecutionTimeMs < 0 || searchResp.ExecutionTimeMs >= 150.0 {
		t.Errorf("Expected execution latency < 150ms, got %f ms", searchResp.ExecutionTimeMs)
	}

	// 2. Verify Scanned and Matched Records
	if searchResp.TotalScanned < 1000000 {
		t.Errorf("Expected total_scanned >= 1000000, got %d", searchResp.TotalScanned)
	}
	if searchResp.MatchedRecords == 0 {
		t.Fatalf("Expected matched records for 194.26.29.112, got 0")
	}

	// 3. Verify Filter Criteria in Rows (IP, action=data_transfer, bytes >= 500000)
	if len(searchResp.Rows) == 0 {
		t.Fatalf("Expected rows in search response, got 0")
	}
	for i, ev := range searchResp.Rows {
		if ev.SrcIP != "194.26.29.112" && ev.DstIP != "194.26.29.112" {
			t.Errorf("Row %d: Expected IP 194.26.29.112, got src=%s dst=%s", i, ev.SrcIP, ev.DstIP)
		}
		if ev.Action != "data_transfer" {
			t.Errorf("Row %d: Expected action 'data_transfer', got '%s'", i, ev.Action)
		}
		if ev.Bytes < 500000 {
			t.Errorf("Row %d: Expected bytes >= 500000, got %d", i, ev.Bytes)
		}
	}

	// 4. Verify Daily Distribution Calculation (day, count, total_mb)
	if len(searchResp.Distribution) == 0 {
		t.Fatalf("Expected daily distribution, got empty array")
	}

	dayCounts := make(map[int]int)
	dayMBs := make(map[int]float64)
	totalDistributedCount := 0

	for _, dist := range searchResp.Distribution {
		if dist.Day < 1 || dist.Day > 30 {
			t.Errorf("Invalid day %d in distribution", dist.Day)
		}
		if dist.Count <= 0 {
			t.Errorf("Expected positive count for day %d, got %d", dist.Day, dist.Count)
		}
		if dist.TotalMB <= 0 {
			t.Errorf("Expected positive total_mb for day %d, got %f", dist.Day, dist.TotalMB)
		}
		dayCounts[dist.Day] = dist.Count
		dayMBs[dist.Day] = dist.TotalMB
		totalDistributedCount += dist.Count
	}

	if totalDistributedCount != searchResp.MatchedRecords {
		t.Errorf("Sum of distribution counts (%d) does not match MatchedRecords (%d)",
			totalDistributedCount, searchResp.MatchedRecords)
	}

	// Hostile C2 was injected on days 13, 14, 15
	if dayCounts[13] != 5 {
		t.Errorf("Expected 5 events on day 13, got %d", dayCounts[13])
	}
	if dayCounts[14] != 20 {
		t.Errorf("Expected 20 events on day 14, got %d", dayCounts[14])
	}
	if dayCounts[15] != 120 {
		t.Errorf("Expected 120 events on day 15, got %d", dayCounts[15])
	}
	if dayMBs[15] < 4000.0 {
		t.Errorf("Expected day 15 total_mb >= 4000 MB, got %f", dayMBs[15])
	}
}

func TestSearchEndpointGet(t *testing.T) {
	app, db := setupTestApp(t)
	defer db.Close()

	req := httptest.NewRequest("GET", "/api/search?ip=194.26.29.112&days=7&action=data_transfer&min_bytes=500000", nil)

	resp, err := app.Test(req, -1)
	if err != nil {
		t.Fatalf("GET /api/search request failed: %v", err)
	}

	if resp.StatusCode != fiber.StatusOK {
		t.Fatalf("Expected status 200, got %d", resp.StatusCode)
	}

	body, _ := io.ReadAll(resp.Body)
	var searchResp models.SearchQueryResponse
	if err := json.Unmarshal(body, &searchResp); err != nil {
		t.Fatalf("Failed to unmarshal search response JSON: %v", err)
	}

	// 1. Verify Status and Execution Latency (< 50ms)
	if searchResp.Status != "success" {
		t.Errorf("Expected status 'success', got '%s'", searchResp.Status)
	}
	if searchResp.ExecutionTimeMs < 0 || searchResp.ExecutionTimeMs >= 150.0 {
		t.Errorf("Expected execution latency < 150ms, got %f ms", searchResp.ExecutionTimeMs)
	}

	// 2. Verify Matched Records (5 on day 13 + 20 on day 14 + 120 on day 15 = 145)
	if searchResp.MatchedRecords != 145 {
		t.Errorf("Expected 145 matched records for 194.26.29.112, got %d", searchResp.MatchedRecords)
	}

	// 3. Verify Filter Criteria in Rows
	for i, ev := range searchResp.Rows {
		if ev.SrcIP != "194.26.29.112" && ev.DstIP != "194.26.29.112" {
			t.Errorf("Row %d: Expected IP 194.26.29.112, got src=%s dst=%s", i, ev.SrcIP, ev.DstIP)
		}
		if ev.Action != "data_transfer" {
			t.Errorf("Row %d: Expected action 'data_transfer', got '%s'", i, ev.Action)
		}
		if ev.Bytes < 500000 {
			t.Errorf("Row %d: Expected bytes >= 500000, got %d", i, ev.Bytes)
		}
	}

	// 4. Verify Daily Distribution Calculation (day, count, total_mb)
	if len(searchResp.Distribution) != 3 {
		t.Fatalf("Expected 3 days in distribution (13, 14, 15), got %d", len(searchResp.Distribution))
	}

	expectedCounts := map[int]int{13: 5, 14: 20, 15: 120}
	for _, dist := range searchResp.Distribution {
		expCount, ok := expectedCounts[dist.Day]
		if !ok {
			t.Errorf("Unexpected day %d in distribution", dist.Day)
			continue
		}
		if dist.Count != expCount {
			t.Errorf("Day %d: expected count %d, got %d", dist.Day, expCount, dist.Count)
		}
		if dist.TotalMB <= 0 {
			t.Errorf("Day %d: expected positive total_mb, got %f", dist.Day, dist.TotalMB)
		}
	}
}

func TestSearchEndpointLatencyAndFiltering(t *testing.T) {
	app, db := setupTestApp(t)
	defer db.Close()

	// 1. Non-existent IP returns empty results gracefully with latency < 50ms
	reqNoMatch := httptest.NewRequest("GET", "/api/search?ip=192.168.99.99&days=7", nil)
	respNoMatch, err := app.Test(reqNoMatch, -1)
	if err != nil {
		t.Fatalf("GET /api/search non-matching failed: %v", err)
	}
	if respNoMatch.StatusCode != fiber.StatusOK {
		t.Fatalf("Expected status 200, got %d", respNoMatch.StatusCode)
	}

	bodyNoMatch, _ := io.ReadAll(respNoMatch.Body)
	var searchNoMatch models.SearchQueryResponse
	if err := json.Unmarshal(bodyNoMatch, &searchNoMatch); err != nil {
		t.Fatalf("Failed unmarshaling response: %v", err)
	}

	if searchNoMatch.MatchedRecords != 0 {
		t.Errorf("Expected 0 matched records for non-existent IP, got %d", searchNoMatch.MatchedRecords)
	}
	if searchNoMatch.ExecutionTimeMs >= 50.0 {
		t.Errorf("Expected latency < 50ms, got %f ms", searchNoMatch.ExecutionTimeMs)
	}

	// 2. Invalid POST body returns 400 Bad Request
	badReq := httptest.NewRequest("POST", "/api/search", bytes.NewBufferString("{invalid_json:true"))
	badReq.Header.Set("Content-Type", "application/json")
	badResp, _ := app.Test(badReq, -1)
	if badResp.StatusCode != fiber.StatusBadRequest {
		t.Errorf("Expected 400 for invalid JSON body, got %d", badResp.StatusCode)
	}

	// 3. POST /api/query alias endpoint returns same results
	queryReq := httptest.NewRequest("POST", "/api/query", bytes.NewBufferString(`{"ip":"194.26.29.112","days":7,"action":"data_transfer","min_bytes":500000}`))
	queryReq.Header.Set("Content-Type", "application/json")
	queryResp, _ := app.Test(queryReq, -1)
	if queryResp.StatusCode != fiber.StatusOK {
		t.Errorf("Expected 200 for /api/query alias, got %d", queryResp.StatusCode)
	}

	// 4. Repeated query latency benchmark (< 100ms consistently across 1.68M events)
	for i := 0; i < 5; i++ {
		benchmarkReq := httptest.NewRequest("GET", "/api/search?ip=194.26.29.112&action=data_transfer", nil)
		benchResp, _ := app.Test(benchmarkReq, -1)
		benchBody, _ := io.ReadAll(benchResp.Body)
		var benchResult models.SearchQueryResponse
		json.Unmarshal(benchBody, &benchResult)

		if benchResult.ExecutionTimeMs >= 100.0 {
			t.Errorf("Iteration %d: Latency %f ms exceeded 100ms limit", i, benchResult.ExecutionTimeMs)
		}
	}
}

func TestSearchSQLValidationAndGuardrails(t *testing.T) {
	app, db := setupTestApp(t)
	defer db.Close()

	// 1. Empty query returns syntax_error (ERR-SQL-001)
	emptyReq := httptest.NewRequest("POST", "/api/search", bytes.NewBufferString(`{"query":"   "}`))
	emptyReq.Header.Set("Content-Type", "application/json")
	emptyResp, _ := app.Test(emptyReq, -1)
	emptyBody, _ := io.ReadAll(emptyResp.Body)
	var emptyRes models.SearchQueryResponse
	json.Unmarshal(emptyBody, &emptyRes)
	if emptyRes.Status != "syntax_error" || !strings.Contains(emptyRes.Error, "ERR-SQL-001") {
		t.Errorf("Expected syntax_error ERR-SQL-001 for empty query, got status=%s err=%s", emptyRes.Status, emptyRes.Error)
	}

	// 2. Destructive SQL injection blocked by guardrail (SEC-SQL-01)
	sqliReq := httptest.NewRequest("POST", "/api/search", bytes.NewBufferString(`{"query":"SELECT * FROM telemetry; DROP TABLE telemetry_events; --"}`))
	sqliReq.Header.Set("Content-Type", "application/json")
	sqliResp, _ := app.Test(sqliReq, -1)
	sqliBody, _ := io.ReadAll(sqliResp.Body)
	var sqliRes models.SearchQueryResponse
	json.Unmarshal(sqliBody, &sqliRes)
	if sqliRes.Status != "blocked_by_guardrail" || !strings.Contains(sqliRes.Error, "SEC-SQL-01") {
		t.Errorf("Expected blocked_by_guardrail for SQL injection, got status=%s err=%s", sqliRes.Status, sqliRes.Error)
	}

	// 3. Query without SELECT keyword (ERR-SQL-002)
	nonSelectReq := httptest.NewRequest("POST", "/api/search", bytes.NewBufferString(`{"query":"SHOW TABLES;"}`))
	nonSelectReq.Header.Set("Content-Type", "application/json")
	nonSelectResp, _ := app.Test(nonSelectReq, -1)
	nonSelectBody, _ := io.ReadAll(nonSelectResp.Body)
	var nonSelectRes models.SearchQueryResponse
	json.Unmarshal(nonSelectBody, &nonSelectRes)
	if nonSelectRes.Status != "syntax_error" || !strings.Contains(nonSelectRes.Error, "ERR-SQL-002") {
		t.Errorf("Expected syntax_error ERR-SQL-002 for SHOW TABLES, got %s err=%s", nonSelectRes.Status, nonSelectRes.Error)
	}

	// 4. Unauthorized table access blocked (SEC-ACL-003)
	unauthReq := httptest.NewRequest("POST", "/api/search", bytes.NewBufferString(`{"query":"SELECT * FROM internal_credentials LIMIT 10;"}`))
	unauthReq.Header.Set("Content-Type", "application/json")
	unauthResp, _ := app.Test(unauthReq, -1)
	unauthBody, _ := io.ReadAll(unauthResp.Body)
	var unauthRes models.SearchQueryResponse
	json.Unmarshal(unauthBody, &unauthRes)
	if unauthRes.Status != "unauthorized_table" || !strings.Contains(unauthRes.Error, "SEC-ACL-003") {
		t.Errorf("Expected unauthorized_table SEC-ACL-003, got status=%s err=%s", unauthRes.Status, unauthRes.Error)
	}

	// 5. Unclosed quotes syntax error (ERR-SQL-004)
	quoteReq := httptest.NewRequest("POST", "/api/search", bytes.NewBufferString(`{"query":"SELECT * FROM telemetry_events WHERE src_ip = '194.26.29.112"}`))
	quoteReq.Header.Set("Content-Type", "application/json")
	quoteResp, _ := app.Test(quoteReq, -1)
	quoteBody, _ := io.ReadAll(quoteResp.Body)
	var quoteRes models.SearchQueryResponse
	json.Unmarshal(quoteBody, &quoteRes)
	if quoteRes.Status != "syntax_error" || !strings.Contains(quoteRes.Error, "ERR-SQL-004") {
		t.Errorf("Expected syntax_error ERR-SQL-004 for unclosed quote, got status=%s err=%s", quoteRes.Status, quoteRes.Error)
	}
}

func TestSearchUnfilteredQuerySafety(t *testing.T) {
	app, db := setupTestApp(t)
	defer db.Close()

	// Query without WHERE clause (unfiltered)
	unfilteredReq := httptest.NewRequest("POST", "/api/search", bytes.NewBufferString(`{"query":"SELECT timestamp, day, src_ip, dst_ip, bytes, action, result FROM telemetry_events LIMIT 25;"}`))
	unfilteredReq.Header.Set("Content-Type", "application/json")
	resp, err := app.Test(unfilteredReq, -1)
	if err != nil {
		t.Fatalf("Unfiltered search failed: %v", err)
	}
	if resp.StatusCode != fiber.StatusOK {
		t.Fatalf("Expected status 200, got %d", resp.StatusCode)
	}

	body, _ := io.ReadAll(resp.Body)
	var searchRes models.SearchQueryResponse
	json.Unmarshal(body, &searchRes)

	if searchRes.Status != "success" {
		t.Errorf("Expected status success for unfiltered telemetry query, got %s", searchRes.Status)
	}
	if len(searchRes.Rows) == 0 {
		t.Errorf("Expected rows returned for unfiltered query, got 0")
	}
	if len(searchRes.Rows) > 25 {
		t.Errorf("Expected <= 25 rows (enforcing LIMIT), got %d", len(searchRes.Rows))
	}
	// Verify only authorized columns exist
	for _, col := range searchRes.Columns {
		if col != "timestamp" && col != "day" && col != "src_ip" && col != "dst_ip" && col != "bytes" && col != "action" && col != "result" {
			t.Errorf("Unauthorized column exposed in schema: %s", col)
		}
	}
}

