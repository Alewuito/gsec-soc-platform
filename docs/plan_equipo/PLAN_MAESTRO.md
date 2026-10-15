# Master Specification & Plan de Operaciones — IV Malackathon (Incidente en el GSEC)

> **Golden Rule**: 4 líneas de trabajo independientes trabajando en paralelo. Cada módulo debe obedecer estrictamente los contratos de API JSON definidos abajo sin renombrar campos ni alterar rutas.  
> **Cierre oficial cuestionario / oleadas**: Jueves 15/10/2026 a las 19:30 peninsular.

---

## 1. División Modular de los 4 Tracks (Completamente Desacoplados)

### Track 1: Database & Live Threat Hunting (DuckDB)
- **Alcance**: Normalizar/exponer los 9.15M eventos en `incidente_gsec.duckdb`, crear la vista obligatoria `VISTA_MUY_INTERESANTE`, enmascarar columnas sensibles TLP:RED para el usuario de solo lectura `malackathon` (`Mlk.2026_xxxxxxx`) y procesar `oleada1.json`, `oleada2.json`, `oleada3.json`.
- **Cero Dependencia**: Expone tablas y vistas estándar en DuckDB.

### Track 2: Backend API Engine (Go + Fiber)
- **Alcance**: Conectar a `incidente_gsec.duckdb` (solo lectura para telemetría, lectura/escritura para triaje de alertas), autenticación por roles (`analista` y `responsable`) vía `.env`, consultas SQL 100% parametrizadas (anti-inyección) y servir los endpoints REST inmutables en el puerto `8080`.
- **Cero Dependencia**: Verificable inmediatamente con `curl` o `go test`.

### Track 3: Analyst Console Frontend (React + Vite + Zustand)
- **Alcance**: Conectar Zustand y fetch a los endpoints REST (`VITE_API_URL=http://localhost:8080`). Implementar Login de 2 roles, tabla exploradora con 4 filtros (`user`, `host`, `source`, `from`/`to`), selector de triaje de alertas (`nueva`, `en_investigacion`, `cerrada` + `notes`) y enlazar el grafo de movimiento lateral React Flow. Cero `dangerouslySetInnerHTML` (anti-XSS estricto).
- **Cero Dependencia**: Interceptor/fallback local con las mismas estructuras JSON hasta que el backend esté listo.

### Track 4: CI/CD, Security Hardening & Official Deliverables
- **Alcance**: Mantener `.github/workflows/ci-console.yml`, escribir tests de seguridad automatizados, rellenar `ENTREGA.md` (modelo STRIDE y diagrama de arquitectura), `BITACORA.md`, `respuestas.json` (12/12 validadas) y los 3 documentos en `informe/` (Técnico 6p, Ejecutivo 1p, Legal AEPD/INCIBE/TLP 2p).

---

## 2. Contratos Inmutables de la API (Puerto 8080)

### 1. Autenticación: `POST /api/auth/login`
- **Request**:
  ```json
  { "username": "string", "password": "string" }
  ```
- **Response (200 OK)**:
  ```json
  {
    "token": "sess_tok_string",
    "user": {
      "username": "analista",
      "role": "analista"
    }
  }
  ```

### 2. Explorador de Telemetría: `GET /api/events`
- **Query Params**: `?user=&host=&source=&from=2026-09-15T00:00:00Z&to=2026-10-15T23:59:59Z&limit=100&offset=0`
- **Seguridad**: Consultas parametrizadas obligatorias (`?`).
- **Response (200 OK)**:
  ```json
  {
    "total": 9156675,
    "items": [
      {
        "event_id": "evt_101",
        "timestamp": "2026-10-02T14:22:10Z",
        "source": "proxy",
        "user": "lgarcia",
        "host": "ws-mal-017",
        "action": "allow",
        "severity": "critical",
        "mitre_technique": "T1071.001",
        "raw_summary": "POST https://api.telemetry-sync.example/api/v2/telemetry/..."
      }
    ]
  }
  ```

### 3. Volumen Temporal y Anomalías: `GET /api/stats/timeline`
- **Query Params**: `?user=&host=&source=`
- **Response (200 OK)**:
  ```json
  {
    "buckets": [
      { "timestamp": "2026-09-11T00:00:00Z", "total_events": 305120, "anomaly_score": 0.85, "alerts_count": 4 },
      { "timestamp": "2026-09-21T00:00:00Z", "total_events": 312450, "anomaly_score": 0.92, "alerts_count": 8 },
      { "timestamp": "2026-10-05T00:00:00Z", "total_events": 489210, "anomaly_score": 0.99, "alerts_count": 28 }
    ]
  }
  ```

### 4. Lista de Alertas y Triaje: `GET /api/alerts` & `PATCH /api/alerts/:id`
- **GET /api/alerts Response (200 OK)**:
  ```json
  {
    "alerts": [
      {
        "id": "INC-01",
        "title": "Phishing Initial Access & First C2 Beacon",
        "timestamp": "2026-09-11T07:20:00Z",
        "host": "ws-mal-017",
        "user": "lgarcia",
        "severity": "critical",
        "mitre_tactic": "Initial Access",
        "mitre_technique": "T1566.002",
        "status": "nueva",
        "notes": "Implante wupdsvc.dll iniciado via PoC_CVE-2026-4418.sln.lnk",
        "updated_by": "sistema"
      }
    ]
  }
  ```
- **PATCH /api/alerts/:id Request**:
  ```json
  {
    "status": "en_investigacion",
    "notes": "Confirmado balizamiento C2 periódico.",
    "updated_by": "analista"
  }
  ```

### 5. Grafo de Movimiento Lateral y MITRE: `GET /api/incident/graph`
- **Response (200 OK)**:
  ```json
  {
    "nodes": [
      { "id": "ws-mal-017", "label": "ws-mal-017 (Paciente 0)", "type": "workstation", "compromised": true },
      { "id": "srv-files-01", "label": "srv-files-01 (Servidor Ficheros)", "type": "server", "compromised": true },
      { "id": "db-intel-01", "label": "db-intel-01 (Vault PostgreSQL)", "type": "db", "compromised": true },
      { "id": "c2-sync", "label": "api.telemetry-sync.example", "type": "c2", "compromised": true },
      { "id": "cloud-exfil", "label": "files.cloudbox-storage.example", "type": "cloud", "compromised": true }
    ],
    "edges": [
      { "id": "e1", "source": "ws-mal-017", "target": "c2-sync", "label": "Beaconing C2 (T1071.001)", "timestamp": "2026-09-11T07:20:00Z" },
      { "id": "e2", "source": "ws-mal-017", "target": "srv-files-01", "label": "Lateral SMB adm_lab (T1021.002)", "timestamp": "2026-09-17T00:45:00Z" },
      { "id": "e3", "source": "srv-files-01", "target": "db-intel-01", "label": "psql svc_intel_backup 184k rows", "timestamp": "2026-09-18T01:00:00Z" },
      { "id": "e4", "source": "srv-files-01", "target": "cloud-exfil", "label": "Exfiltracion 1.38 GB PUT (T1567.002)", "timestamp": "2026-09-21T01:50:00Z" }
    ],
    "mitre_heatmap": [
      { "technique_id": "T1566.002", "name": "Spearphishing Link", "tactic": "Initial Access", "count": 1 },
      { "technique_id": "T1059.001", "name": "PowerShell", "tactic": "Execution", "count": 14 },
      { "technique_id": "T1003.001", "name": "LSASS Memory", "tactic": "Credential Access", "count": 1 },
      { "technique_id": "T1021.002", "name": "SMB Admin Shares", "tactic": "Lateral Movement", "count": 25 },
      { "technique_id": "T1567.002", "name": "Exfiltration to Cloud Storage", "tactic": "Exfiltration", "count": 276 },
      { "technique_id": "T1486", "name": "Data Encrypted for Impact", "tactic": "Impact", "count": 25 }
    ]
  }
  ```

---

## 3. Estado de CI/CD y Verificación de Puertas de Seguridad

El pipeline `.github/workflows/ci-console.yml` ya está integrado y configurado:
- Puerta 1: `python3 starter-kit/validar_respuestas.py respuestas.json` (Validado con 0 errores).
- Puerta 2: Compilación de `tactical-ui` con `npm run build` (0 errores TypeScript).
- Puerta 3: Análisis estático de seguridad SAST anti-XSS prohibiendo `dangerouslySetInnerHTML`.
- Puerta 4: Compilación y test del backend Go con `go test -v ./...`.
