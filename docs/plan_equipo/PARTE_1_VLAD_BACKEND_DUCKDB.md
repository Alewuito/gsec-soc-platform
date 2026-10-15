# Tarea Parte 1 — Vlad (Antigravity): Backend Go & Motor de Datos DuckDB

> **Objetivo**: Conectar el `api-engine` de Go Fiber con `incidente_gsec.duckdb` (9.15M eventos reales) y habilitar los requisitos obligatorios del Reto 1 (Base de Datos protegida) y Reto 2 (API de la Consola).  
> **Directorio de trabajo principal**: `gsec-soc-platform/api-engine/`  
> **Base de Datos**: `incidente_gsec.duckdb`

---

## 1. Misión Principal

Debes transformar el backend existente para que responda a la consola React con datos reales de DuckDB y cumpla con las especificaciones del jurado del Reto 1:
1. **Conexión DuckDB en Go**: Abrir `incidente_gsec.duckdb` en modo lectura y ejecutar consultas analíticas ultra-rápidas parametrizadas.
2. **Endpoints de Consola (Reto 2)**:
   - Autenticación con 2 roles: `analista` y `responsable`.
   - Consulta paginada y filtrable de eventos de seguridad.
   - Triaje de alertas forenses y notas de caso persistidas.
3. **Seguridad y Vistas en DuckDB (Reto 1)**:
   - Definir la vista `VISTA_MUY_INTERESANTE`.
   - Crear vistas enmascaradas para personas objetivo TLP:RED (`inv_personas_objetivo`).
   - Configurar el acceso para el usuario `malackathon` (contraseña `Mlk.2026_xxxxxxx`).

---

## 2. Especificación de Endpoints REST (Contrato API con Artina)

### A. Autenticación (`/api/auth/login`)
- **Método**: `POST /api/auth/login`
- **Request Body**:
  ```json
  { "username": "analista", "password": "..." }
  ```
- **Response**:
  ```json
  {
    "token": "sess_tok_xxx",
    "user": {
      "username": "analista",
      "role": "analista", // o "responsable"
      "name": "Operador SOC N2"
    }
  }
  ```
- **Credenciales por defecto**:
  - `analista` / `Analista_GSEC.2026` -> Rol `analista` (solo triaje y notas).
  - `responsable` / `Lead_GSEC.2026` -> Rol `responsable` (cierre de incidentes y contención SOAR).

### B. Línea Temporal de Eventos (`/api/events`)
- **Método**: `GET /api/events`
- **Query Params**:
  - `page` (default 1), `limit` (default 50)
  - `user` (opcional: ej. `lgarcia`, `pnavarrol`)
  - `host` (opcional: ej. `ws-mal-017`, `srv-files-01`)
  - `source` (opcional: `edr`, `firewall`, `proxy`, `winsec`, `vpn`, `dbaudit`)
  - `start_time`, `end_time` (ISO-8601 UTC)
- **Response**:
  ```json
  {
    "total": 184230,
    "page": 1,
    "limit": 50,
    "data": [
      {
        "ts": "2026-09-11T07:20:00Z",
        "source": "proxy",
        "host": "ws-mal-017",
        "user": "lgarcia",
        "summary": "POST https://api.telemetry-sync.example/api/v2/telemetry/...",
        "action": "allow"
      }
    ]
  }
  ```

### C. Alertas con Triaje (`/api/alerts` & `PATCH /api/alerts/:id`)
- **Método**: `GET /api/alerts`
- **Response (200 OK)**:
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
- **Método**: `PATCH /api/alerts/:id`
- **Request Body**:
  ```json
  {
    "status": "en_investigacion",
    "notes": "Confirmada baliza C2 cada 30 min desde ws-mal-017.",
    "updated_by": "analista"
  }
  ```

### D. Notas de Caso (`/api/cases/notes`)
- **Método**: `GET /api/cases/notes` y `POST /api/cases/notes` para registrar hallazgos del analista.

---

## 3. Reto 1: Scripts y Vistas de Base de Datos DuckDB

Crea en `docs/reto1_database.sql` las sentencias que el jurado evaluará:

```sql
-- 1. VISTA_MUY_INTERESANTE: Consultas a objetivos TLP:RED sin caso asignado
CREATE OR REPLACE VIEW VISTA_MUY_INTERESANTE AS
SELECT 
    d.ts,
    d.db_user,
    d.client_host,
    d.statement,
    p.target_id,
    p.nombre || ' ' || p.apellidos AS objetivo_afectado,
    p.case_id,
    c.analista_asignado,
    CASE 
        WHEN d.db_user != c.analista_asignado THEN 'ALERTA: ACCESO NO ASIGNADO A TLP:RED'
        ELSE 'ACCESO NOMINAL'
    END AS estado_acceso
FROM dbaudit d
JOIN inv_personas_objetivo p ON d.statement LIKE '%' || p.target_id || '%'
JOIN inv_casos c ON p.case_id = c.case_id
WHERE c.tlp = 'RED' AND d.db_user != c.analista_asignado;

-- 2. Vistas Enmascaradas (Proteger TLP:RED ante usuario malackathon)
CREATE OR REPLACE VIEW inv_personas_objetivo_masked AS
SELECT 
    target_id,
    CASE WHEN confidencial THEN '*** CONFIDENCIAL TLP:RED ***' ELSE nombre END AS nombre,
    CASE WHEN confidencial THEN '*** ENMASCARADO ***' ELSE apellidos END AS apellidos,
    CASE WHEN confidencial THEN 'anonimizado@gsec-lab.test' ELSE email END AS email,
    organizacion,
    pais,
    case_id,
    confidencial
FROM inv_personas_objetivo;
```

---

## 4. Checklist Paso a Paso para Vlad

- [ ] **Paso 1**: Verificar que DuckDB carga correctamente en `api-engine`:
  `go run ./cmd/server` o crear un helper en `internal/database/duckdb.go` usando `database/sql` con driver DuckDB o CLI en proceso.
- [ ] **Paso 2**: Implementar el controlador de autenticación en `internal/handlers/auth.go` con los dos roles requeridos.
- [ ] **Paso 3**: Implementar el controlador de eventos filtrables en `internal/handlers/events.go`. Asegurarse de que todas las variables SQL usen parámetros (`?`) para evitar cualquier inyección SQL que reste puntos con el jurado.
- [ ] **Paso 4**: Implementar el almacén en memoria / SQLite / DuckDB para las alertas y sus estados de triaje (`nueva`, `investigacion`, `cerrada`).
- [ ] **Paso 5**: Generar el script SQL del Reto 1 (`docs/reto1_database.sql`) con `VISTA_MUY_INTERESANTE` y las vistas enmascaradas.
