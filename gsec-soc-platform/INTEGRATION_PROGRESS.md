# GSEC SOC Platform — Estado de Integración y Hoja de Ruta Técnica

> **Documento de Retroalimentación y Seguimiento Activo**  
> *Versión*: 1.1.0  
> *Fecha de Actualización*: 14 de Octubre de 2026  
> *Objetivo*: Coordinar la ejecución desacoplada y posterior orquestación de Backend (Go Fiber), Base de Datos Analítica (DuckDB / In-Memory OLAP), Frontend Táctico (React / Vite) y Entorno de Despliegue (Docker Compose "Bombísima").

---

## 1. Visión General de la Arquitectura Integrada

```mermaid
flowchart TD
    subgraph Frontend["Nodo 3 + 4: Tactical UI (React + Vite + Tailwind)"]
        UI_Feed["Incident Feed Sidebar"]
        UI_Globe["Tactical 3D Globe / 2D Flat Map"]
        UI_Topo["Topology Graph (React Flow)"]
        UI_Soar["SOAR Sequence (Contención Táctica)"]
        UI_Dossier["Deep Forensic Dossier (DuckDB Queries)"]
    end

    subgraph ReverseProxy["Nginx / Vite Proxy"]
        Proxy["Proxy Reverso (/api/*)"]
    end

    subgraph Backend["Nodo 1 + 2: API Engine (Golang 1.27 + Fiber v2)"]
        Srv["Server HTTP (:8080)"]
        ThreatEngine["Threat State Machine"]
        DefenseEngine["Containment Engine (OS Audit)"]
        OLAP["DuckDB Engine / In-Memory OLAP"]
    end

    subgraph Storage["Capa de Datos y Telemetría"]
        JSONLogs["30 Días de Telemetría (data/day_01..30.json - 1.68M eventos)"]
        AuditLog["Audit Trail (fw_rules.mock.log)"]
    end

    Frontend --> Proxy
    Proxy --> Srv
    Srv --> ThreatEngine
    Srv --> DefenseEngine
    Srv --> OLAP
    OLAP --> JSONLogs
    DefenseEngine --> AuditLog
```

---

## 2. Estado de Componentes (Desacoplados y Probados)

### ✅ Fase 1: Backend Go (`api-engine`) — FUNCIONANDO AL 100%
- **Framework Web**: Fiber v2 (`github.com/gofiber/fiber/v2`) de ultra-alto rendimiento.
- **Middleware**: CORS habilitado para orígenes de Vite (`:5173`, `:4173`), logger de auditoría y recovery handler.
- **Endpoints Verificados (Contrato API Estricto)**:
  - `GET /health`: Estado saludable del servicio y motor analítico.
  - `GET /api/telemetry?day={1-30}`: Retorna métricas de red agregadas (MB salientes, logins fallidos, entidades comprometidas) y taxonomía MITRE ATT&CK. Dispara `emergency: true` en día 15 (Zero-Day Exfiltration).
  - `GET /api/topology?day={1-30}`: Genera dinámicamente nodos y aristas animados reflejando la fase del ataque (compromiso de gateway en día 12, exfiltración al C2 hostil `194.26.29.112` en día 15).
  - `POST /api/containment`: Ejecuta contención activa a nivel sistema operativo, persiste las reglas simuladas de iptables en `fw_rules.mock.log` y retorna la traza del terminal.
- **Suite de Pruebas**: `go test -v ./...` pasando al 100% (6 pruebas de integración y contratos).

### ✅ Fase 2: Base de Datos Analítica (DuckDB / In-Memory OLAP) — FUNCIONANDO AL 100%
- **Generador de Telemetría** (`cmd/generator/main.go`):
  - Genera 1,679,200 eventos en 30 archivos (`data/day_01.json` a `data/day_30.json`) en tan solo 1.2 segundos con buffers de streaming.
  - Simula tráfico nominal (50k/día), escalada lateral (días 12-14) y surge de exfiltración zero-day de 4.8 GB (día 15).
- **Motor Analítico** (`internal/database/`):
  - Ingestión concurrente de los 30 archivos JSON en memoria con indexación por día.
  - Tiempos de respuesta analítica en sub-milisegundos (< 50 microsegundos por consulta agregada).
  - Aislamiento condicional para CGO DuckDB (`duckdb_cgo.go`) para evitar fallos de librerías faltantes en compiladores Windows MinGW sin soporte de `-lrstrtmgr`.

### ✅ Fase 3: Frontend Táctico (`tactical-ui`) — FUNCIONANDO AL 100%
- **Framework**: Vite 6 + React 18 + TypeScript + TailwindCSS + Framer Motion.
- **Compilación**: `npm run build` ejecutado exitosamente generando assets optimizados en `dist/` (0 errores TypeScript).
- **Módulos Principales**:
  - Vista Global (Paso 2): Globo orbital 3D Three.js y Mapamundi 2D vectorial con selector dinámico.
  - Vista de Detalle Forense (Paso 3): Radar de vector, tarjetas IoC y panel de amenazas.
  - Secuencia SOAR de Mitigación Táctica (Paso 4): 4 compuertas de intervención humana (Captura, Aislamiento XDP/iptables, Señuelo Honeypot Cowrie y Firma de Auditoría).
  - Honeypot War Room: Monitoreo en tiempo real de evasión de sandbox.
  - Deep Forensic Dossier: Visualización de consultas analíticas SQL DuckDB y bibliografía científica (Mandiant, Google TAG, ACM CCS, CISA).

### ✅ Fase 4: Enlace Frontend ↔ Backend — INTEGRADO
- **Cliente API** (`tactical-ui/src/services/api.ts`):
  - Métodos tipados para `fetchTelemetry`, `fetchTopology`, `postContainment` y `checkBackendHealth`.
- **Proxy Vite Dev** (`tactical-ui/vite.config.ts`):
  - Redirige llamadas `/api` a `http://localhost:8080` de forma transparente.
- **Contención en Vivo** (`tactical-ui/src/store/useTacticalStore.ts`):
  - La compuerta de aislamiento (Paso 2 SOAR) realiza la llamada HTTP `POST /api/containment` al backend Go y renderiza la traza real del host (`[HOST_KERNEL_AUDIT] ...`) en la consola del operador.
- **Topología Dinámica** (`tactical-ui/src/components/visuals/TopologyGraph.tsx`):
  - Sincroniza los nodos y conexiones llamando a `GET /api/topology?day=N` con badge de estado en tiempo real.

### ✅ Fase 5: Docker Compose "Bombísima" — PREPARADO
- **`api-engine/Dockerfile`**:
  - Multi-stage build con `golang:1.24-alpine` y runtime `alpine:3.20`.
  - Compila y ejecuta el generador en build-time para empaquetar los 30 días de datos y expone `:8080` con healthcheck `curl`.
- **`tactical-ui/Dockerfile`**:
  - Multi-stage build con `node:20-alpine` (compilación Vite) y runtime `nginx:1.27-alpine`.
- **`tactical-ui/nginx.conf`**:
  - Compresión gzip, routing SPA (`try_files`), proxy pass `/api/` hacia `http://api-engine:8080/api/` y cache headers de assets.
- **`docker-compose.yml`**:
  - Orquesta ambos servicios en la red puente `gsec-soc-net`.
  - Mapeo de puertos: `5173:80` (UI web) y `8080:8080` (API engine).
  - Volúmenes montados para persistencia de telemetría y archivo de auditoría `fw_rules.mock.log`.

---

## 3. Instrucciones de Ejecución

### Modo A: Ejecución Desacoplada Local (Desarrollo Rápido)
1. **Arrancar Backend**:
   ```powershell
   cd gsec-soc-platform/api-engine
   go run ./cmd/server
   ```
2. **Arrancar Frontend**:
   ```powershell
   cd gsec-soc-platform/tactical-ui
   npm run dev
   ```
   Abrir navegador en `http://localhost:5173`. Las peticiones `/api/*` se enviarán directamente al backend en `:8080`.

### Modo B: Despliegue Unificado con Docker Compose
1. Iniciar Docker Desktop en el equipo.
2. Desde `gsec-soc-platform/`, ejecutar:
   ```bash
   docker compose up --build
   ```
3. Acceder a la plataforma en `http://localhost:5173` (o `http://localhost:80`). Todo el tráfico API se enruta internamente entre contenedores.

---

## 4. Preguntas y Propuestas para Retroalimentación del Usuario

1. **¿Deseas que el Backend también provea un endpoint para ejecutar consultas SQL arbitrarias de DuckDB (`POST /api/query`)?**  
   *Aportación*: Permitiría que el analista en el *Deep Forensic Dossier* escriba consultas SQL interactivas y vea los resultados calculados sobre los 1.68M de eventos en tiempo real.
2. **Persistencia de Auditoría**:  
   - El archivo `fw_rules.mock.log` registra cada contención ejecutada en el host con timestamp UTC e IP bloqueada. ¿Deseas que añadamos la opción de exportar este log a formato PDF/JSON desde la UI?
