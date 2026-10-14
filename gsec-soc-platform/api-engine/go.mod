module gsec-soc-platform/api-engine

go 1.24

// =============================================================================
// DEPENDENCIAS NECESARIAS (ejecutar `go mod tidy` tras añadir los imports)
// =============================================================================
//
// Las dependencias principales que necesitará este módulo son:
//
// 1. github.com/gofiber/fiber/v2        → Framework HTTP de alto rendimiento (API REST)
// 2. github.com/gofiber/fiber/v2/middleware/cors → Middleware CORS para permitir peticiones del frontend React
// 3. github.com/marcboeker/go-duckdb    → Driver DuckDB para Go (requiere CGO + GCC en PATH)
//
// Para instalarlas, ejecutar desde este directorio (api-engine/):
//   go get github.com/gofiber/fiber/v2
//   go get github.com/gofiber/fiber/v2/middleware/cors
//   go get github.com/marcboeker/go-duckdb
//   go mod tidy
//
// ⚠️  REQUISITO CRÍTICO: DuckDB necesita CGO habilitado.
//     En Windows se necesita GCC (MinGW-w64 o TDM-GCC) en el PATH.
//     Variable de entorno: CGO_ENABLED=1
// =============================================================================

require (
	github.com/gofiber/fiber/v2 v2.52.15
	github.com/marcboeker/go-duckdb v1.8.5
)

require (
	github.com/andybalholm/brotli v1.1.1 // indirect
	github.com/apache/arrow-go/v18 v18.1.0 // indirect
	github.com/go-viper/mapstructure/v2 v2.2.1 // indirect
	github.com/goccy/go-json v0.10.5 // indirect
	github.com/google/flatbuffers v25.1.24+incompatible // indirect
	github.com/google/uuid v1.6.0 // indirect
	github.com/klauspost/compress v1.17.11 // indirect
	github.com/klauspost/cpuid/v2 v2.2.9 // indirect
	github.com/mattn/go-colorable v0.1.13 // indirect
	github.com/mattn/go-isatty v0.0.20 // indirect
	github.com/mattn/go-runewidth v0.0.16 // indirect
	github.com/pierrec/lz4/v4 v4.1.22 // indirect
	github.com/rivo/uniseg v0.2.0 // indirect
	github.com/valyala/bytebufferpool v1.0.0 // indirect
	github.com/valyala/fasthttp v1.51.0 // indirect
	github.com/valyala/tcplisten v1.0.0 // indirect
	github.com/zeebo/xxh3 v1.0.2 // indirect
	golang.org/x/exp v0.0.0-20250128182459-e0ece0dbea4c // indirect
	golang.org/x/mod v0.22.0 // indirect
	golang.org/x/sync v0.10.0 // indirect
	golang.org/x/sys v0.29.0 // indirect
	golang.org/x/tools v0.29.0 // indirect
	golang.org/x/xerrors v0.0.0-20240903120638-7835f813f4da // indirect
)
