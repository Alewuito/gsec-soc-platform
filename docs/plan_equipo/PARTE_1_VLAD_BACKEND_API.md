# Tarea Parte 1 — Vlad (Antigravity): Backend Go REST API Engine

> **Objetivo**: Desarrollar y servir la API REST de alto rendimiento en Go Fiber (`api-engine` escuchando en el puerto `8080`), consumiendo la base de datos `incidente_gsec.duckdb` preparada por Adrián, garantizando autenticación por roles, consultas 100% parametrizadas (anti-inyección SQL) y cumplimiento estricto de los contratos JSON.  
> **Directorio de trabajo principal**: `gsec-soc-platform/api-engine/`  
> **Base de Datos de consulta**: `incidente_gsec.duckdb` (modo lectura de telemetría)  
> **Modelo de IA**: Antigravity (Google DeepMind)

---

## 1. Misión Principal

Adrián se encarga de la ingestión masiva de DuckDB, las vistas obligatorias (`VISTA_MUY_INTERESANTE`) y el enmascaramiento TLP:RED. **Tu responsabilidad se concentra en el Motor de API en Go (Reto 2)**:
1. **Servidor HTTP Go Fiber en Puerto 8080**:
   - Escuchar en `0.0.0.0:8080` (o `localhost:8080`) con CORS habilitado para `http://localhost:5173`.
2. **Autenticación con 2 Roles (`POST /api/auth/login`)**:
   - Soporte para credenciales de entorno o fijas:
     - `analista` / `Analista_GSEC.2026` (Rol: `analista`, permisos de lectura de eventos y triaje a `en_investigacion`).
     - `responsable` / `Lead_GSEC.2026` (Rol: `responsable`, permisos completos, cierre de alertas `cerrada` y mitigación SOAR).
   - Generación de token de sesión o JWT devuelto en la respuesta JSON.
3. **Explorador de Telemetría Filtrable (`GET /api/events`)**:
   - Lectura de eventos desde DuckDB o vistas analíticas con soporte para parámetros query: `user`, `host`, `source`, `from`, `to`, `limit` (default 50), `offset` (default 0).
   - **CRÍTICO DE SEGURIDAD**: Todas las consultas SQL a DuckDB **deben usar parámetros preparados (`?`)**. Jamás concatenar cadenas (`fmt.Sprintf("... WHERE user = '%s'", u)`) para evitar que el jurado descuente puntos por SQL Injection.
4. **Agregación Temporal de Volumen (`GET /api/stats/timeline`)**:
   - Devolver conteos agregados por buckets temporales (días u horas) para alimentar el DVR scrubber y detectar los picos anómalos (11/09 balizamiento inicial, 17/09 movimiento lateral, 21/09 exfiltración 1.38 GB, 05/10 ransomware).
5. **Triaje de Alertas y Notas (`GET /api/alerts` & `PATCH /api/alerts/:id`)**:
   - Almacenar y actualizar el estado de las alertas (`nueva`, `en_investigacion`, `cerrada`) y el historial de notas añadidas por los analistas.
6. **Grafo de Movimiento Lateral y MITRE (`GET /api/incident/graph`)**:
   - Servir la topología de nodos y aristas con las técnicas MITRE ATT&CK identificadas.
7. **Suite de Pruebas Automatizadas (`go test ./...`)**:
   - Garantizar que todos los tests unitarios pasen en el pipeline de GitHub Actions (`ci-console.yml`).

---

## 2. Contratos Inmutables de la API (Puerto 8080)

Tu código debe responder exactamente a estas rutas y estructuras JSON:

### A. Autenticación: `POST /api/auth/login`
- **Request Body**:
  ```json
  { "username": "analista", "password": "Analista_GSEC.2026" }
  ```
- **Response (200 OK)**:
  ```json
  {
    "token": "sess_tok_analista_gsec_2026",
    "user": {
      "username": "analista",
      "role": "analista"
    }
  }
  ```
- **Response (401 Unauthorized)**:
  ```json
  { "error": "Credenciales inválidas" }
  ```

### B. Explorador de Telemetría: `GET /api/events`
- **Query Params**:
  - `user`: filtro de usuario (ej. `lgarcia`, `pnavarrol`, `adm_lab`)
  - `host`: filtro de equipo (ej. `ws-mal-017`, `srv-files-01`)
  - `source`: filtro de origen (`windows_security`, `firewall`, `vpn`, `dns`, `proxy`, `email`, `db_audit`)
  - `from`: fecha inicio ISO-8601 UTC (ej. `2026-09-11T00:00:00Z`)
  - `to`: fecha fin ISO-8601 UTC (ej. `2026-10-15T23:59:59Z`)
  - `limit`: entero (por defecto 50 o 100)
  - `offset`: entero (por defecto 0)
- **Implementación SQL Segura (Anti-SQLi)**:
  ```go
  query := "SELECT event_id, ts, source, user_id, host_id, action, severity, mitre_technique, raw_summary FROM telemetry_events WHERE 1=1"
  var args []interface{}
  if user != "" {
      query += " AND user_id = ?"
      args = append(args, user)
  }
  if host != "" {
      query += " AND host_id = ?"
      args = append(args, host)
  }
  query += " ORDER BY ts DESC LIMIT ? OFFSET ?"
  args = append(args, limit, offset)
  ```
- **Response (200 OK)**:
  ```json
  {
    "total": 9156675,
    "items": [
      {
        "event_id": "evt_proxy_001",
        "timestamp": "2026-09-11T07:20:00Z",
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

### C. Estadísticas Temporales: `GET /api/stats/timeline`
- **Response (200 OK)**:
  ```json
  {
    "buckets": [
      { "timestamp": "2026-09-11T00:00:00Z", "total_events": 305120, "anomaly_score": 0.85, "alerts_count": 4 },
      { "timestamp": "2026-09-17T00:00:00Z", "total_events": 312450, "anomaly_score": 0.92, "alerts_count": 8 },
      { "timestamp": "2026-09-21T00:00:00Z", "total_events": 410200, "anomaly_score": 0.95, "alerts_count": 12 },
      { "timestamp": "2026-10-05T00:00:00Z", "total_events": 489210, "anomaly_score": 0.99, "alerts_count": 28 }
    ]
  }
  ```

### D. Alertas y Triaje: `GET /api/alerts` & `PATCH /api/alerts/:id`
- **GET /api/alerts (200 OK)**:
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
      },
      {
        "id": "INC-02",
        "title": "LSASS Memory Dump & Credential Theft",
        "timestamp": "2026-09-11T07:35:00Z",
        "host": "ws-mal-017",
        "user": "lgarcia",
        "severity": "critical",
        "mitre_tactic": "Credential Access",
        "mitre_technique": "T1003.001",
        "status": "en_investigacion",
        "notes": "Acceso 0x1010 sobre lsass.exe por wupdsvc.dll. Cuenta comprometida: adm_lab",
        "updated_by": "analista"
      },
      {
        "id": "INC-03",
        "title": "Intel Vault Exfiltration to Cloud Storage",
        "timestamp": "2026-09-21T01:50:00Z",
        "host": "srv-files-01",
        "user": "svc_intel_backup",
        "severity": "critical",
        "mitre_tactic": "Exfiltration",
        "mitre_technique": "T1567.002",
        "status": "en_investigacion",
        "notes": "1.38 GB (184.230 registros) exfiltrados en 276 partes a files.cloudbox-storage.example",
        "updated_by": "analista"
      },
      {
        "id": "INC-04",
        "title": "Malaka Locker Ransomware Deployment",
        "timestamp": "2026-10-05T02:40:00Z",
        "host": "ws-mal-017",
        "user": "adm_lab",
        "severity": "critical",
        "mitre_tactic": "Impact",
        "mitre_technique": "T1486",
        "status": "cerrada",
        "notes": "Contenido a las 02:58 UTC via regla Deny-Quarantine-VLAN21-22 en 25 equipos.",
        "updated_by": "responsable"
      }
    ]
  }
  ```
- **PATCH /api/alerts/:id Request Body**:
  ```json
  {
    "status": "en_investigacion",
    "notes": "Confirmado balizamiento cada 30 min por analista de guardia.",
    "updated_by": "analista"
  }
  ```
- **PATCH /api/alerts/:id Response (200 OK)**:
  Devuelve el objeto de la alerta actualizado con HTTP 200.

### E. Grafo de Movimiento Lateral: `GET /api/incident/graph`
- Devuelve nodos (`workstation`, `server`, `db`, `c2`, `cloud`), aristas con técnicas MITRE, y el `mitre_heatmap`.

---

## 3. Checklist Paso a Paso para Vlad

- [ ] **Paso 1**: Verificar que `gsec-soc-platform/api-engine` compila limpiamente con `go build ./...`.
- [ ] **Paso 2**: Implementar el middleware CORS para autorizar peticiones desde `http://localhost:5173`.
- [ ] **Paso 3**: Implementar el handler `POST /api/auth/login` validando roles `analista` y `responsable`.
- [ ] **Paso 4**: Implementar el handler `GET /api/events` con consultas SQL preparadas (`?`) sobre DuckDB.
- [ ] **Paso 5**: Implementar el handler `GET /api/stats/timeline` con agregación por fecha.
- [ ] **Paso 6**: Implementar `GET /api/alerts` y `PATCH /api/alerts/:id` con persistencia en memoria/SQLite.
- [ ] **Paso 7**: Implementar `GET /api/incident/graph` devolviendo la topología forense completa.
- [ ] **Paso 8**: Ejecutar `go test -v ./...` y verificar que el 100% de los tests pasan.
