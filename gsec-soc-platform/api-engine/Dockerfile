# =============================================================================
# DOCKERFILE — GSEC SOC API ENGINE (GOLANG FIBER + OLAP ENGINE)
# Multi-stage build optimizado para producción
# =============================================================================

# --- Etapa 1: Builder ---
FROM golang:1.24-alpine AS builder

WORKDIR /app

# Instalar dependencias de compilación
RUN apk add --no-cache git ca-certificates tzdata

# Copiar definiciones de módulos
COPY go.mod go.sum ./
RUN go mod download

# Copiar código fuente
COPY . .

# Compilar generador sintético y servidor REST
RUN CGO_ENABLED=0 GOOS=linux go build -ldflags="-s -w" -o /app/bin/generator ./cmd/generator
RUN CGO_ENABLED=0 GOOS=linux go build -ldflags="-s -w" -o /app/bin/server ./cmd/server

# Ejecutar el generador para pre-popular los 30 días de telemetría (1.68M eventos)
RUN /app/bin/generator

# --- Etapa 2: Imagen Final Mínima ---
FROM alpine:3.20

WORKDIR /app

# Dependencias mínimas de ejecución y healthcheck
RUN apk add --no-cache ca-certificates tzdata curl

# Copiar binario y datos generados
COPY --from=builder /app/bin/server /app/server
COPY --from=builder /app/data /app/data

ENV PORT=8080
EXPOSE 8080

# Healthcheck para Docker Compose
HEALTHCHECK --interval=10s --timeout=3s --start-period=5s --retries=3 \
  CMD curl -f http://localhost:8080/health || exit 1

ENTRYPOINT ["/app/server"]
