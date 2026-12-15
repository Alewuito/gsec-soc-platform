# GSEC Sentinel — SOC Incident Response Platform

Plataforma táctica de respuesta a incidentes (SOC) orientada a la detección, triaje y contención forense de amenazas **Zero-Day**. Desarrollada para el reto **Google GSEC** del **III Malackathon (ETSII · Universidad de Málaga)** por el equipo *Extremoblando*.

![Go 1.24](https://img.shields.io/badge/Go-1.24%20%7C%20Fiber%20v2-00ADD8?style=flat-square)
![DuckDB OLAP](https://img.shields.io/badge/DuckDB-OLAP%201.68M%20events-FFF000?style=flat-square&logoColor=black)
![React 18](https://img.shields.io/badge/React%2018-TypeScript%20%7C%20Vite-3178C6?style=flat-square)
![PostgreSQL OCSF](https://img.shields.io/badge/PostgreSQL-OCSF%20Schema-4169E1?style=flat-square)
![License](https://img.shields.io/badge/License-All%20Rights%20Reserved%20(Permission%20Required)-b91c1c?style=flat-square)

---

## Resumen

**GSEC Sentinel** combina un motor analítico concurrente en **Go (Fiber + DuckDB en memoria)** capaz de indexar y consultar **1.679.200 eventos** en sub-segundos con una interfaz táctica en **React + TypeScript** inspirada en consolas SecOps como Google Chronicle y Mandiant.

La plataforma sigue una **máquina de estados estricta en 3 pasos** diseñada para reducir la carga cognitiva del analista en incidentes sin firma previa:

```text
[1. Acceso y rol RBAC] -> [2. Vista global 3D/2D + Triaje] -> [3. Detalle forense + Playbook en 4 compuertas]
```

---

## Inicio rápido

### Opción 1 — Docker Compose (recomendada)

Levanta el backend Go (con los 30 días de telemetría pregenerados en la imagen) y el frontend servido tras Nginx en un solo comando:

```bash
docker compose -f gsec-soc-platform/docker-compose.yml up --build
```

- **Consola táctica (UI):** `http://localhost:5173`
- **API Go + DuckDB:** `http://localhost:8080` (`GET /health`)

También disponible desde la raíz con `npm run docker:up` y `npm run docker:down`.

### Opción 2 — Desarrollo local (Go 1.24+ y Node.js 20+)

1. **Backend Go + motor DuckDB OLAP:**
   ```bash
   cd gsec-soc-platform/api-engine
   go run ./cmd/generator
   go run ./cmd/server
   ```
2. **Frontend React + Vite** (en otra terminal):
   ```bash
   cd gsec-soc-platform/tactical-ui
   npm ci
   npm run dev
   ```
3. Abre `http://localhost:5173`.

En **Windows**, también puedes usar el lanzador de 1 clic desde la raíz del repositorio:

```powershell
.\gsec-soc-platform\start-platform.ps1
```

### Opción 3 — Previsualización standalone (sin backend ni Node.js)

Abre [`gsec-soc-platform/preview.html`](./gsec-soc-platform/preview.html) directamente en cualquier navegador moderno para inspeccionar el visor cartográfico, el avatar HUD SARGENTIN y el flujo del playbook forense.

---

## Pruebas y verificación

```bash
# Suite automatizada del backend Go (15/15 PASS)
cd gsec-soc-platform/api-engine
go run ./cmd/generator
go test -v ./...

# Compilación de producción y chequeo TypeScript del frontend
cd gsec-soc-platform/tactical-ui
npm ci
npm run build

# Validación de entregables oficiales JSON
python3 starter-kit/validar_respuestas.py --schema-dir starter-kit respuestas.json oleada1.json oleada2.json
```

La integración continua en [`.github/workflows/ci-console.yml`](./.github/workflows/ci-console.yml) ejecuta la validación de esquemas JSON, el build TypeScript + chequeo anti-XSS (`dangerouslySetInnerHTML`) y los tests del backend Go en cada push.

---

## Capacidades principales

- **Motor OLAP sub-segundo (Go + DuckDB):** ingesta de 30 días de telemetría (1,68M eventos) con búsqueda filtrada, distribución diaria y agregación de ancho de banda/anomalías.
- **Cartografía táctica dual:** globo orbital 3D (Three.js / `react-globe.gl`) y mapamundi vectorial 2D (Apache ECharts + Natural Earth 110m) anclados sobre la sede defendida (`Málaga HQ [-4.4212, 36.7201]`), con modo pantalla completa y tema oscuro/claro.
- **Workbench de triaje y RBAC:** vistas diferenciadas por rol (`OPERADOR-7`, `CISO-ALPHA`, `LEAD-FORENSIC`), filtros combinables, notas de caso y bloqueo de acciones privilegiadas.
- **Playbook forense Zero-Day en 4 compuertas:** secuencia obligatoria sin resolución mágica en un clic:
  1. `/investigar` — volcado de memoria y extracción de IoCs SHA-256.
  2. `/aislar_host` — aislamiento del host y traza de regla `iptables`/XDP.
  3. `/crear_senuelo` — despliegue de honeypot de engaño activo (Cowrie/Dionaea) y desvío de tráfico.
  4. `/auditar` — firma del certificado forense y cierre del incidente.
- **Topología de red y capa OCSF:** visualización de nodos comprometidos/aislados (estilo eBPF / Cilium Hubble) y esquema normalizado en **PostgreSQL OCSF** con loader Python en [`pg-database/`](./pg-database).

---

## Estructura del repositorio

```text
├── gsec-soc-platform/
│   ├── api-engine/        # Backend Go Fiber v2 + motor DuckDB OLAP + tests + Dockerfile
│   ├── tactical-ui/       # Frontend React 18 + Vite + TypeScript + Three.js + ECharts + Nginx
│   ├── docker-compose.yml # Despliegue contenerizado api-engine + tactical-ui
│   ├── preview.html       # Vista previa standalone sin dependencias locales
│   └── start-platform.*   # Lanzadores rápidos para Windows (.ps1 / .bat)
├── pg-database/           # Base de datos PostgreSQL con esquema OCSF, auditoría y loader Python
├── informe/               # Resumen ejecutivo, informe técnico y plan de respuesta
├── docs/                  # Especificaciones técnicas, RBAC, paleta SOC y bitácoras
├── scripts/               # Scripts Python de análisis forense de oleadas y telemetría
├── starter-kit/           # Esquemas JSON y validador de entregables del reto
└── LICENSE                # Licencia (todos los derechos reservados — uso bajo permiso)
```

---

## Endpoints principales de la API

| Método | Ruta | Descripción |
| :--- | :--- | :--- |
| `GET` | `/health` | Estado de salud del motor API |
| `GET` | `/api/telemetry?day=15` | Telemetría agregada, métricas y anomalías MITRE ATT&CK del día (`1..30`) |
| `GET` | `/api/topology?day=15` | Nodos y aristas de topología de red (movimiento lateral / exfiltración) |
| `GET` / `POST` | `/api/search` | Búsqueda OLAP filtrada sobre eventos indexados y distribución por días |
| `POST` | `/api/containment` | Ejecución de acciones de contención y registro de reglas |
| `POST` | `/api/playbook/:action` | Compuertas forenses (`investigate`, `isolate`, `decoy`, `audit`) |
| `WS` | `/ws/telemetry` | Canal WebSocket para actualización en tiempo real |

---

## Stack tecnológico

| Capa | Tecnologías |
| :--- | :--- |
| **Backend & OLAP** | Go 1.24, Fiber v2, DuckDB, WebSockets |
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS, Zustand, Framer Motion |
| **Visualización** | Three.js (`react-globe.gl`), Apache ECharts, Natural Earth GeoJSON |
| **Datos & OCSF** | PostgreSQL, Python (OCSF loader y scripts forenses) |
| **Despliegue & CI** | Docker, Docker Compose, Nginx, GitHub Actions |

---

## Licencia y permisos de uso

**Todos los derechos reservados.** Consulta el archivo [`LICENSE`](./LICENSE) para los términos completos.

- **Permitido:** visualizar el código y ejecutarlo en local con fines de evaluación personal, académica o procesos de selección.
- **Requiere permiso previo por escrito:** cualquier reutilización, copia, modificación, redistribución, despliegue o uso comercial/productivo.

Para solicitar permiso de uso o contactar con el autor:

- Portfolio: [suitoport.is-a.dev](https://suitoport.is-a.dev)
- LinkedIn: [linkedin.com/in/sui-to](https://www.linkedin.com/in/sui-to/)
- GitHub: [github.com/Alewuito](https://github.com/Alewuito)
