package database

// =============================================================================
// MOTOR ANALÍTICO DUCKDB — CONEXIÓN, INGESTIÓN E INDEXACIÓN OLAP
// =============================================================================
//
// PROPÓSITO:
//   Este paquete gestiona toda la interacción con DuckDB, el motor de base de
//   datos analítico (OLAP) que permite consultar millones de eventos de
//   telemetría en milisegundos.
//
//   DuckDB funciona como SQLite pero optimizado para análisis: se ejecuta
//   dentro del mismo proceso de Go (in-process), no necesita servidor externo,
//   y puede leer archivos JSON directamente con read_json_auto().
//
// FLUJO DE OPERACIÓN:
//   1. InitDuckDB()           → Abre la BD, ingiere los JSON, crea índices
//   2. QueryTelemetryByDay()  → Consulta agregada para un día específico
//   3. La conexión se cierra en cmd/server/main.go con defer db.Close()
//
// REQUISITOS:
//   - CGO_ENABLED=1 (variable de entorno)
//   - GCC instalado en PATH (MinGW-w64 en Windows, gcc en Linux/Mac)
//   - Dependencia: github.com/marcboeker/go-duckdb
//
// SI FALLA LA COMPILACIÓN POR CGO:
//   ================================================================================
//   🚨 HUMAN ACTION REQUIRED: CGO / GCC no encontrado
//   ================================================================================
//   Causa: DuckDB para Go necesita un compilador de C (CGO).
//   Instalar en Windows:
//     1. Descargar MinGW-w64 de https://www.mingw-w64.org/
//     2. Añadir su carpeta bin/ al PATH del sistema
//     3. Verificar: gcc --version
//   Alternativa: Usar TDM-GCC (https://jmeubank.github.io/tdm-gcc/)
//   ================================================================================
//
// =============================================================================

// TODO: Descomentar estos imports cuando se instalen las dependencias:
//
// import (
// 	"database/sql"
// 	"fmt"
// 	_ "github.com/marcboeker/go-duckdb"
// )

// =============================================================================
// FUNCIÓN 1: InitDuckDB — Inicializar base de datos e ingerir telemetría
// =============================================================================
//
// TODO: Implementar esta función:
//
// func InitDuckDB(dbPath string) (*sql.DB, error) {
//
//     // PASO 1: Abrir conexión a DuckDB
//     // --------------------------------
//     // DuckDB usa el driver estándar database/sql de Go.
//     // Si dbPath es una cadena vacía "", DuckDB opera en memoria (más rápido).
//     // Si dbPath es un archivo (ej: "data/gsec.duckdb"), persiste en disco.
//     //
//     //   db, err := sql.Open("duckdb", dbPath)
//     //   if err != nil { return nil, fmt.Errorf("error abriendo DuckDB: %w", err) }
//
//     // PASO 2: Ingerir los archivos JSON generados
//     // ---------------------------------------------
//     // DuckDB puede leer archivos JSON directamente sin importarlos manualmente.
//     // La función read_json_auto() escanea el esquema automáticamente.
//     //
//     // El wildcard data/day_*.json captura day_01.json, day_02.json, ..., day_30.json
//     //
//     //   _, err = db.Exec(`
//     //       CREATE TABLE IF NOT EXISTS events AS
//     //       SELECT * FROM read_json_auto('data/day_*.json');
//     //   `)
//     //   if err != nil { return nil, fmt.Errorf("error ingiriendo JSON: %w", err) }
//
//     // PASO 3: Crear índice sobre la columna "day"
//     // ---------------------------------------------
//     // Este índice es CRÍTICO para el rendimiento del timeline scrubber.
//     // Sin él, cada consulta por día haría un full-scan de millones de filas.
//     // Con él, las consultas son sub-milisegundo.
//     //
//     //   _, err = db.Exec(`CREATE INDEX IF NOT EXISTS idx_events_day ON events(day);`)
//     //   if err != nil { return nil, fmt.Errorf("error creando índice: %w", err) }
//
//     // PASO 4: Verificar la ingestión
//     // --------------------------------
//     // Consultar el total de eventos ingeridos para confirmar que todo fue bien.
//     //
//     //   var totalEvents int64
//     //   row := db.QueryRow("SELECT COUNT(*) FROM events")
//     //   row.Scan(&totalEvents)
//     //   fmt.Printf("📊 DuckDB: %d eventos ingeridos y indexados\n", totalEvents)
//
//     //   return db, nil
// }
//
// =============================================================================

// =============================================================================
// FUNCIÓN 2: QueryTelemetryByDay — Consulta agregada por día
// =============================================================================
//
// TODO: Implementar esta función:
//
// Recibe el día (1-30) y devuelve las métricas agregadas para ese día.
// Esta función es llamada por el endpoint GET /api/telemetry?day=N
//
// func QueryTelemetryByDay(db *sql.DB, day int) (totalEvents int64, totalBytesMB float64, failedLogins int, err error) {
//
//     // CONSULTA 1: Total de eventos y bytes del día
//     // -----------------------------------------------
//     //   row := db.QueryRow(`
//     //       SELECT
//     //           COUNT(*)                           AS total_events,
//     //           COALESCE(SUM(bytes), 0) / 1048576.0 AS total_mb
//     //       FROM events
//     //       WHERE day = ?
//     //   `, day)
//     //   err = row.Scan(&totalEvents, &totalBytesMB)
//
//     // CONSULTA 2: Logins fallidos del día
//     // -----------------------------------------------
//     //   row2 := db.QueryRow(`
//     //       SELECT COUNT(*)
//     //       FROM events
//     //       WHERE day = ? AND action = 'auth_attempt' AND result = 'failure'
//     //   `, day)
//     //   err = row2.Scan(&failedLogins)
//
//     //   return totalEvents, totalBytesMB, failedLogins, err
// }
//
// =============================================================================

// =============================================================================
// FUNCIÓN 3 (OPCIONAL): QueryTopEventsForDay — Top eventos sospechosos
// =============================================================================
//
// TODO (opcional): Implementar si se quieren mostrar los eventos individuales
// más sospechosos de un día en el feed de incidentes del frontend.
//
// func QueryTopEventsForDay(db *sql.DB, day int, limit int) ([]models.LogEvent, error) {
//     // Consultar los eventos con mayor volumen de bytes (posibles exfiltraciones)
//     //   rows, err := db.Query(`
//     //       SELECT timestamp, day, src_ip, dst_ip, bytes, action, result
//     //       FROM events
//     //       WHERE day = ?
//     //       ORDER BY bytes DESC
//     //       LIMIT ?
//     //   `, day, limit)
//     //   ...
// }
//
// =============================================================================
