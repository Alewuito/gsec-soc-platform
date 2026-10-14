//go:build cgo && duckdb

package database

// =============================================================================
// MOTOR DUCKDB OLAP NATIVO (CGO ENABLED)
// =============================================================================
//
// Se compila únicamente cuando se especifica la flag de compilación:
//   go build -tags duckdb ./...
// =============================================================================

import (
	"database/sql"
	"fmt"
	"path/filepath"
	"sync"

	_ "github.com/marcboeker/go-duckdb"
	"gsec-soc-platform/api-engine/internal/models"
)

// DB representa el wrapper sobre la conexión sql.DB de DuckDB.
type DB struct {
	mu     sync.RWMutex
	sqlDB  *sql.DB
	closed bool
}

// InitDuckDB inicializa la base de datos DuckDB e ingiere los archivos JSON.
func InitDuckDB(dbPath string) (*DB, error) {
	sqlDB, err := sql.Open("duckdb", dbPath)
	if err != nil {
		return nil, fmt.Errorf("error abriendo DuckDB: %w", err)
	}

	globPattern := filepath.Join("data", "day_*.json")
	query := fmt.Sprintf(`
		CREATE TABLE IF NOT EXISTS events AS 
		SELECT * FROM read_json_auto('%s');
		CREATE INDEX IF NOT EXISTS idx_events_day ON events(day);
	`, filepath.ToSlash(globPattern))

	_, err = sqlDB.Exec(query)
	if err != nil {
		// Si aún no existen los archivos data/day_*.json, crear la tabla vacía
		_, _ = sqlDB.Exec(`
			CREATE TABLE IF NOT EXISTS events (
				timestamp VARCHAR,
				day INTEGER,
				src_ip VARCHAR,
				dst_ip VARCHAR,
				bytes BIGINT,
				action VARCHAR,
				result VARCHAR
			);
			CREATE INDEX IF NOT EXISTS idx_events_day ON events(day);
		`)
	}

	var count int64
	_ = sqlDB.QueryRow("SELECT COUNT(*) FROM events").Scan(&count)
	fmt.Printf("📊 DuckDB Nativo CGO: %d eventos indexados en DuckDB\n", count)

	return &DB{sqlDB: sqlDB}, nil
}

// QueryTelemetryByDay devuelve las métricas del día consultado en DuckDB.
func QueryTelemetryByDay(db *DB, day int) (totalEvents int64, totalBytesMB float64, failedLogins int, err error) {
	if db == nil {
		return 0, 0, 0, fmt.Errorf("db handle is nil")
	}
	return db.QueryTelemetryByDay(day)
}

// QueryTelemetryByDay método de la estructura DB.
func (db *DB) QueryTelemetryByDay(day int) (totalEvents int64, totalBytesMB float64, failedLogins int, err error) {
	db.mu.RLock()
	defer db.mu.RUnlock()

	if db.closed || db.sqlDB == nil {
		return 0, 0, 0, fmt.Errorf("database is closed")
	}

	row := db.sqlDB.QueryRow(`
		SELECT 
			COUNT(*) AS total_events,
			COALESCE(SUM(bytes), 0) / 1048576.0 AS total_mb
		FROM events
		WHERE day = ?
	`, day)

	if err := row.Scan(&totalEvents, &totalBytesMB); err != nil {
		return 0, 0, 0, err
	}

	rowAuth := db.sqlDB.QueryRow(`
		SELECT COUNT(*)
		FROM events
		WHERE day = ? AND action = 'auth_attempt' AND result = 'failure'
	`, day)

	if err := rowAuth.Scan(&failedLogins); err != nil {
		return totalEvents, totalBytesMB, 0, err
	}

	return totalEvents, totalBytesMB, failedLogins, nil
}

// QueryTopEventsForDay consulta los eventos de mayor transferencia en DuckDB.
func QueryTopEventsForDay(db *DB, day int, limit int) ([]models.LogEvent, error) {
	if db == nil || db.sqlDB == nil {
		return nil, fmt.Errorf("db is closed or nil")
	}

	rows, err := db.sqlDB.Query(`
		SELECT timestamp, day, src_ip, dst_ip, bytes, action, result
		FROM events
		WHERE day = ?
		ORDER BY bytes DESC
		LIMIT ?
	`, day, limit)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var events []models.LogEvent
	for rows.Next() {
		var ev models.LogEvent
		if err := rows.Scan(&ev.Timestamp, &ev.Day, &ev.SrcIP, &ev.DstIP, &ev.Bytes, &ev.Action, &ev.Result); err != nil {
			return nil, err
		}
		events = append(events, ev)
	}

	return events, nil
}

// Close cierra la conexión DuckDB.
func (db *DB) Close() error {
	db.mu.Lock()
	defer db.mu.Unlock()
	if db.sqlDB != nil {
		err := db.sqlDB.Close()
		db.closed = true
		return err
	}
	db.closed = true
	return nil
}
