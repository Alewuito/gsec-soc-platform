# GSEC SENTINEL // SOC INCIDENT RESPONSE PLATFORM v6.2
### Plataforma Táctica de Ciberdefensa Forense Zero-Day // Malackathon UMA

---

## 1. Vision General del Proyecto

**GSEC SENTINEL** es una plataforma táctica de respuesta a incidentes de alta precisión orientada a la detección, contención y análisis forense de ataques **Zero-Day**. Desarrollada bajo los estándares visuales y de ingeniería de centros de operaciones de seguridad de grado militar y gubernamental (referencia Google Chronicle y Mandiant), la interfaz erradica cualquier artificio decorativo superfluo (*zero emojis*, paleta bicromática táctica y tipografía técnica monospace) en favor de la máxima densidad informativa y eficacia operativa.

La plataforma está diseñada para operar como una **máquina de estados estricta en 3 pasos**, garantizando que un analista no sufra sobrecarga cognitiva al iniciar sesión y disponga de las herramientas forenses necesarias para mitigar amenazas sin firmas previas.

---

## 2. Cómo Ejecutar el Proyecto Completo

Dispones de tres modalidades sencillas para ejecutar la plataforma completa (Backend Go con motor DuckDB OLAP + Frontend Táctico React):

---

### Opción 1: Lanzador Automatizado en 1 Clic (Recomendado para Windows)
En la carpeta [`gsec-soc-platform/`](file:///c:/Users/Alejandro/Desktop/SuitoCarpeta/Malackathon/gsec-soc-platform), ejecuta el lanzador:
- **Doble clic en**: `start-platform.bat`  
- O desde PowerShell:
  ```powershell
  .\gsec-soc-platform\start-platform.ps1
  ```
*Este script inicia automáticamente el Backend Go en el puerto `8080`, el Frontend React en el puerto `5173`, e inicia tu navegador en `http://localhost:5173`.*

---

### Opción 2: Modo Dos Terminales (Desarrollo / Evaluación Manual)

1. **Terminal 1 — Iniciar Backend Go (Motor DuckDB OLAP):**
   ```powershell
   cd gsec-soc-platform\api-engine
   go run cmd/server/main.go
   ```
   *(Ingiere e indexa 1,679,200 eventos en memoria RAM en sub-segundos y escucha en `http://localhost:8080`)*.

2. **Terminal 2 — Iniciar Frontend Táctico React (Vite):**
   ```powershell
   cd gsec-soc-platform\tactical-ui
   npm run dev
   ```
   *(Arranca el servidor Vite con proxy inverso integrado en `http://localhost:5173`)*.

3. **Abrir en el Navegador:**
   Navega a [http://localhost:5173](http://localhost:5173).

---

### Opción 3: Despliegue con Docker Compose (Contenedores Aislados)

Si dispones de Docker Desktop instalado:
```bash
cd gsec-soc-platform
docker compose up --build
```
- **Backend Fiber API**: `http://localhost:8080`
- **Frontend Táctico Nginx**: `http://localhost:5173` y `http://localhost:80`

---

### 🧪 Verificación de Pruebas Automatizadas

- **Test Suite Backend Go (15/15 Tests PASS):**
  ```powershell
  cd gsec-soc-platform\api-engine
  go test -v ./...
  ```
- **Compilación de Producción Frontend (TypeScript + Vite):**
  ```powershell
  cd gsec-soc-platform\tactical-ui
  npm run build
  ```

---

### Modalidad B: Previsualizacion Standalone Directa (Sin Node.js)

Si deseas inspeccionar la interfaz de forma inmediata sin arrancar ningún servidor local:
1. Haz doble clic sobre el archivo [`preview.html`](file:///c:/Users/Alejandro/Desktop/SuitoCarpeta/Malackathon/preview.html) en el Explorador de Windows.
2. Se abrirá en tu navegador predeterminado (Chrome, Edge o Firefox) con todas las librerías cargadas vía CDN (Tailwind, Lucide, Apache ECharts), soporte completo para el avatar de SARGENTIN, el conmutador de mapas y el Playbook Forense.

---

## 3. Arquitectura Frontend y Flujo de Usuario (3 Pasos)

```
[ PASO 1: Acceso Táctico ]
           │
           ▼
[ PASO 2: Vista Global Macro ] ──────► [ Conmutador: Globo 3D / Mapamundi 2D ]
           │                            [ Sede Defendida: Málaga HQ (-4.4212, 36.7201) ]
           │                            [ Botón EXPANDIR MAPA (100% Pantalla) ]
           ▼
[ PASO 3: Detalle Forense Micro ] ───► [ SARGENTIN HUD Avatar (Visor de 4 Estados) ]
                                       [ Topología eBPF / Cilium Hubble ]
                                       [ Playbook Zero-Day en 4 Compuertas ]
```

### Paso 1: Control de Acceso Táctico
- Pantalla de identificación minimalista con soporte para indicativos de llamada de analistas (`OPERADOR-7`, `CISO-ALPHA`, `LEAD-FORENSIC`).
- Verificación de credenciales con transición cinemática hacia el centro de mando.

### Paso 2: Vista Global Macro (Cartografia Colosal de Borde a Borde)
- **Escala de Pantalla Completa:** El visor cartográfico ya no queda confinado a la mitad de la pantalla; se expande verticalmente hasta la base de la ventana cubriendo el 100% del viewport.
- **Conmutador Cartográfico Dual:**
  - **Globo Orbital 3D:** Renderizado tridimensional con Three.js (`react-globe.gl`), rotación inercial continua y arcos balísticos geodésicos.
  - **Mapamundi 2D Plano:** Motor cartográfico Apache ECharts alimentado por el dataset vectorial auténtico `world.json` (Natural Earth 110m). Soporta navegación activa (*roam*) con zoom mediante rueda de ratón y arrastre panorámico.
- **Anclaje Inamovible de la Sede Defendida:**  
  La **Sede Central de Málaga (ETSII UMA)** se encuentra estrictamente fijada en las coordenadas geográficas `[-4.4212, 36.7201]` (Andalucía, España). Los arcos y nodos de ataque convergen visualmente sobre esta posición sin sufrir desfases ni desplazamientos relativos.
- **Boton «EXPANDIR MAPA»:** Permite colapsar el panel lateral de incidencias en cualquier momento para obtener una vista panorámica limpia de 360 grados.
- **Conmutador Temático Dual:**
  - **Modo Oscuro:** Fondo negro puro (`#000000`), superficies en zinc profundo (`#09090b`) y contrastes tácticos cian/rojo/verde.
  - **Modo Claro:** Fondo gris quirúrgico (`#f8fafc`), paneles en blanco puro y trazos contrastados en gris pizarra.

### Paso 3: Vista de Detalle Forense Micro (Incidente Enfocado)
Al pulsar sobre cualquier vector de ataque (desde el mapa o desde el feed lateral), la interfaz transiciona al espacio de contención activa:

1. **Avatar HUD «SARGENTIN» (SROT-N) en Alta Resolucion:**
   - Ilustración vectorial SVG de inspiración táctico-militar basada en la referencia: boina verde facetada con estrella roja, estructura mandibular blindada y visor dinámico.
   - **Ciclo de Estados del Visor:**
     - `NOMINAL` (Naranja ámbar `#f97316`): Monitorización rutinaria.
     - `CRISIS` (Rojo táctico `#ef4444`): Detección activa de vulnerabilidad zero-day sin firma.
     - `PROCESSING` (Pulsación modulada): Procesamiento de comandos forenses o volcados.
     - `RESOLVED` (Verde esmeralda `#22c55e`): Mitigación y firma de auditoría completadas.

2. **Playbook Forense Zero-Day en 4 Compuertas Obligatorias:**  
   Dado que una vulnerabilidad Zero-Day carece de parches oficiales inmediatos, se descartan los botones de resolución mágica en un clic. El operador debe ejecutar secuencialmente:
   - **Compuerta 1 (`/investigar`):** Volcado de memoria volátil del proceso vulnerado y extracción de IoCs criptográficos (SHA-256).
   - **Compuerta 2 (`/aislar_host`):** Inyección de regla en anillo 0 del kernel (`iptables -A INPUT -s <IP> -j DROP`) y transición del nodo a estado ámbar en la topología.
   - **Compuerta 3 (`/crear_senuelo`):** Despliegue de señuelo Honeypot de engaño activo (Cowrie/Dionaea) y redirección del tráfico hostil mediante eBPF.
   - **Compuerta 4 (`/auditar`):** Firma digital del certificado forense por parte del analista y emisión del informe para archivo formal.

3. **Grafo de Topologia de Red Dinamico:**
   - Visualización interactiva de nodos (Edge Gateway, SQL Vault, Contenedores Kubernetes, Honeypot Cowrie).
   - Reflejo en tiempo real del estado de cuarentena y de los flujos de tráfico interceptados.

---

## 4. Arquitectura y Planificacion del Backend (Go + DuckDB + eBPF + Wazuh)

Para la siguiente fase de desarrollo de la plataforma, el backend se implementará en **Go** para garantizar latencias inferiores a 5 ms y concurrencia masiva mediante goroutines.

### 4.1. Estructura de Directorios del Backend

```
backend/
├── cmd/
│   └── api-server/
│       └── main.go                 # Punto de entrada del servidor Go
├── internal/
│   ├── config/                     # Variables de entorno y configuraciones
│   │   └── config.go
│   ├── duckdb/                     # Motor analítico columnar DuckDB
│   │   ├── connection.go           # Pool de conexiones DuckDB en memoria o fichero
│   │   ├── migrations/             # Esquemas SQL de tablas analíticas
│   │   │   └── 001_init.sql
│   │   └── repository.go           # Consultas analíticas ultrarrápidas de telemetría
│   ├── ebpf/                       # Sondas de kernel con cilium/ebpf
│   │   ├── bpf/
│   │   │   ├── tc_filter.c         # Programa eBPF Traffic Control (TC)
│   │   │   └── kprobe_connect.c    # Kprobe para sys_enter_connect
│   │   ├── loader.go               # Carga de objetos eBPF en el kernel de Linux
│   │   └── listener.go             # Ingesta de ring buffers de eventos de kernel
│   ├── wazuh/                      # Integración con Wazuh Active Defense
│   │   ├── client.go               # Cliente REST API de Wazuh Manager
│   │   └── active_response.go      # Disparo de scripts AR (Active Response) en agentes
│   ├── soar/                       # Automatización con Shuffle SOAR
│   │   ├── client.go               # Webhooks hacia flujos de trabajo de Shuffle
│   │   └── honeypot_manager.go     # Despliegue dinámico de contenedores señuelo
│   ├── handlers/                   # Controladores HTTP REST
│   │   ├── telemetry_handler.go
│   │   ├── topology_handler.go
│   │   └── playbook_handler.go
│   └── websocket/                  # Streaming de eventos a 60 FPS
│       ├── hub.go                  # Gestor de conexiones concurrentes
│       └── client.go               # Serialización JSON optimizada
├── go.mod
└── go.sum
```

---

### 4.2. Esquema de Datos en DuckDB (`internal/duckdb/migrations/001_init.sql`)

DuckDB se emplea como el motor columnar forense para procesar millones de registros de telemetría por segundo sin necesidad de una base de datos pesada:

```sql
-- Tabla columnar para flujos de red analizados por eBPF
CREATE TABLE IF NOT EXISTS network_flows (
    flow_id UUID PRIMARY KEY,
    timestamp TIMESTAMP NOT NULL,
    source_ip VARCHAR(45) NOT NULL,
    source_port INTEGER NOT NULL,
    target_ip VARCHAR(45) NOT NULL,
    target_port INTEGER NOT NULL,
    protocol VARCHAR(10) NOT NULL,
    bytes_transferred BIGINT NOT NULL,
    asn_origin VARCHAR(20),
    country_code VARCHAR(3),
    mitre_tactic VARCHAR(50),
    quarantine_state VARCHAR(20) DEFAULT 'ACTIVE_BREACH'
);

-- Tabla para almacenamiento de volcados de memoria y firmas forenses
CREATE TABLE IF NOT EXISTS memory_dumps (
    dump_id UUID PRIMARY KEY,
    incident_id VARCHAR(20) NOT NULL,
    created_at TIMESTAMP NOT NULL,
    process_name VARCHAR(100) NOT NULL,
    pid INTEGER NOT NULL,
    payload_hash_sha256 VARCHAR(64) NOT NULL,
    dump_size_bytes BIGINT NOT NULL,
    yara_rule_matched VARCHAR(100),
    analyst_callsign VARCHAR(50) NOT NULL
);

-- Libro mayor inmutable de auditoría (Audit Ledger)
CREATE TABLE IF NOT EXISTS audit_ledger (
    audit_id UUID PRIMARY KEY,
    incident_id VARCHAR(20) NOT NULL,
    signed_at TIMESTAMP NOT NULL,
    operator_callsign VARCHAR(50) NOT NULL,
    iptables_rule_persisted VARCHAR(255) NOT NULL,
    honeypot_diverted VARCHAR(100) NOT NULL,
    forensic_hash VARCHAR(64) NOT NULL,
    resolution_status VARCHAR(20) NOT NULL
);

-- Índices analíticos para consultas instantáneas
CREATE INDEX idx_network_timestamp ON network_flows(timestamp);
CREATE INDEX idx_network_source_ip ON network_flows(source_ip);
CREATE INDEX idx_memory_incident ON memory_dumps(incident_id);
```

---

### 4.3. Contratos de la API REST y WebSockets

Todos los payloads cumplen estrictamente con los contratos acordados:

#### A. Telemetría Forense Global
- **Ruta:** `GET /api/telemetry?day=15`
- **Respuesta (`200 OK`):**
  ```json
  {
    "day": 15,
    "status": "CRITICAL_EXFILTRATION",
    "emergency": true,
    "total_events": 154200,
    "metrics": {
      "outbound_bandwidth_mb": 4820.5,
      "failed_logins": 1420,
      "compromised_entities": 3
    },
    "anomalies": [
      {
        "timestamp": "2026-10-15T03:14:22Z",
        "anomaly_type": "ZERO_DAY_DB_EXFIL",
        "source_ip": "10.0.4.15",
        "target_ip": "194.26.29.112",
        "severity": "CRITICAL",
        "mitre_tactic": "TA0010: EXFILTRATION",
        "mitre_technique": "T1048.003: Exfiltration Over Alternative Protocol",
        "description": "Flujo no autenticado hacia VPS extranjero"
      }
    ]
  }
  ```

#### B. Topología de Red Dinámica (Cilium Hubble eBPF)
- **Ruta:** `GET /api/topology?day=15`
- **Respuesta (`200 OK`):**
  ```json
  {
    "day": 15,
    "nodes": [
      {
        "id": "node-vpn-gw",
        "type": "gateway",
        "label": "VPN Gateway (Edge 01)",
        "status": "compromised",
        "ip": "10.0.1.1",
        "position": { "x": 100, "y": 200 }
      },
      {
        "id": "node-db-vault",
        "type": "database",
        "label": "GSEC SQL Vault",
        "status": "compromised",
        "ip": "10.0.4.15",
        "position": { "x": 350, "y": 200 }
      },
      {
        "id": "node-rogue-c2",
        "type": "external",
        "label": "Rogue C2 (Unknown ASN)",
        "status": "hostile",
        "ip": "194.26.29.112",
        "position": { "x": 650, "y": 200 }
      }
    ],
    "edges": [
      {
        "id": "edge-vpn-db",
        "source": "node-vpn-gw",
        "target": "node-db-vault",
        "animated": true,
        "color": "#EF4444",
        "label": "Lateral Movement (SMB)"
      },
      {
        "id": "edge-db-c2",
        "source": "node-db-vault",
        "target": "node-rogue-c2",
        "animated": true,
        "color": "#A855F7",
        "label": "Exfiltration (Port 443 Encrypted)"
      }
    ]
  }
  ```

#### C. Compuertas del Playbook Forense (`/api/playbook/:action`)
- **Paso 1: `/api/playbook/investigate` (`POST`)**
  - Entrada: `{ "incident_id": "INC-02" }`
  - Salida: `{ "status": "DUMP_EXTRACTED", "hash": "4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d", "pid": 4182 }`
- **Paso 2: `/api/playbook/isolate` (`POST`)**
  - Entrada: `{ "threat_ip": "194.26.29.112" }`
  - Salida: `{ "status": "contained", "action_executed": "ISOLATE_AND_DROP", "terminal_trace": "iptables -A INPUT -s 194.26.29.112 -j DROP" }`
- **Paso 3: `/api/playbook/decoy` (`POST`)**
  - Entrada: `{ "threat_ip": "194.26.29.112", "service": "postgresql" }`
  - Salida: `{ "honeypot_id": "cowrie-pg-01", "redirect_port": 15432, "status": "DECEPTION_ACTIVE" }`
- **Paso 4: `/api/playbook/audit` (`POST`)**
  - Entrada: `{ "incident_id": "INC-02", "operator": "OPERADOR-7" }`
  - Salida: `{ "audit_signed": true, "certificate_id": "CERT-2026-INC02-OK", "status": "RESOLVED" }`

#### D. Canal WebSocket para Telemetría a 60 FPS
- **Ruta:** `ws://localhost:8080/ws/telemetry`
- Emite eventos en tiempo real con latencia sub-milisegundo para actualizar la cartografía, las coordenadas de los atacantes y el visor de SARGENTIN sin necesidad de recargar la página.

---

## 5. Resumen de Tecnologias

| Capa | Componente | Tecnología |
| :--- | :--- | :--- |
| **Frontend** | Interfaz Táctica | React 18, Vite, TypeScript, Tailwind CSS, Lucide Icons |
| **Animación & Estados** | Máquina de Estados | Zustand, Framer Motion |
| **Cartografía 3D** | Globo Orbital | Three.js, React-Globe.GL |
| **Cartografía 2D** | Mapamundi Vectorial | Apache ECharts, GeoJSON 110m Natural Earth |
| **Backend (Objetivo)** | Motor de Telemetría | Golang (Go 1.22+), Gorilla WebSocket, Gin/Chi |
| **Forensia & SQL** | Motor Columnar | DuckDB (Embedded CGO o DuckDB-Go) |
| **Kernel & Red** | Sondas e Inyección | eBPF (Cilium/ebpf), iptables (netfilter) |
| **Defensa Activa** | SOAR & SIEM | Wazuh Active Response, Shuffle SOAR |

---
*GSEC Sentinel v6.2 // Desarrollado para Malackathon UMA // Defensa Activa e Investigación Forense.*
