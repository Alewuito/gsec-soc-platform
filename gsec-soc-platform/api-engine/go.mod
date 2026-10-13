module gsec-soc-platform/api-engine

go 1.22.0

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
