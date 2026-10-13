# Backend Technical Specifications (Node 1 & Node 2)

## 1. Node 1: High-Performance Data Engine (Go 1.22+)

### Directory Layout
```
api-engine/
├── cmd/
│   ├── generator/main.go     # Synthetic log generator entrypoint
│   └── server/main.go        # Fiber API server entrypoint
├── internal/
│   ├── database/duckdb.go    # DuckDB initialization, ingestion, indexing
│   └── models/telemetry.go   # Telemetry, Anomaly, Metrics structs
└── data/                     # Raw JSON logs (day_01.json ... day_30.json)
```

### Telemetry Generation Algorithm
*   **Daily Base**: 50,000 events/day for Days 1–11, Days 16–30.
*   **Event Schema**:
    ```go
    type LogEvent struct {
        Timestamp time.Time `json:"timestamp"`
        Day       int       `json:"day"`
        SrcIP     string    `json:"src_ip"`
        DstIP     string    `json:"dst_ip"`
        Bytes     int64     `json:"bytes"`
        Action    string    `json:"action"`
        Result    string    `json:"result"`
    }
    ```
*   **Day 15 Surge**: 150,000+ events with multiple multi-megabyte transfers (up to 50MB/event) targeting external IPs (`194.26.29.112`).
*   **Storage**: Chunked into `api-engine/data/day_{N}.json`.

### DuckDB Ingestion & Indexing
```go
package database

import (
    "database/sql"
    _ "github.com/marcboeker/go-duckdb"
)

func InitDuckDB(dbPath string) (*sql.DB, error) {
    db, err := sql.Open("duckdb", dbPath)
    if err != nil { return nil, err }

    // Ingest all JSON files directly using DuckDB JSON extension
    _, err = db.Exec(`
        CREATE TABLE IF NOT EXISTS events AS 
        SELECT * FROM read_json_auto('data/day_*.json');
        CREATE INDEX IF NOT EXISTS idx_events_day ON events(day);
    `)
    return db, err
}
```

---

## 2. Node 2: Threat Logic & Active Defense (Go 1.22+)

### Directory Layout
```
api-engine/internal/
├── threats/state_machine.go  # Dynamic day evaluation & topology graph generator
└── defense/containment.go    # Wazuh OS command execution & mock audit trace
```

### Containment Engine (`defense/containment.go`)
```go
package defense

import (
    "fmt"
    "os"
    "os/exec"
    "time"
)

func ExecuteContainment(threatIP string) (string, error) {
    now := time.Now().UTC().Format(time.RFC3339)
    cmdRule := fmt.Sprintf("[%s] iptables -A FORWARD -s %s -j DROP", now, threatIP)
    
    // Append to fw_rules.mock.log via host OS execution
    cmd := exec.Command("cmd", "/c", fmt.Sprintf("echo %s >> fw_rules.mock.log", cmdRule))
    // On Linux: exec.Command("bash", "-c", ...)
    
    output, err := cmd.CombinedOutput()
    if err != nil {
        return "", fmt.Errorf("failed executing OS containment: %w (%s)", err, string(output))
    }
    return cmdRule, nil
}
```

### Dynamic Topology Rules (`threats/state_machine.go`)
*   `day < 12`: Normal nodes (`node-vpn-gw`, `node-db-vault`, `node-web-srv`), calm green/blue status.
*   `12 <= day < 15`: `node-vpn-gw` marked `compromised`, red lateral traffic edge to `node-db-vault`.
*   `day >= 15`: `node-db-vault` marked `compromised`, purple edge `#A855F7` to external hostile IP `194.26.29.112`, `emergency = true`.
