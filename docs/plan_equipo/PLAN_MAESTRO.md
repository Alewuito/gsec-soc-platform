# Master Specification & Plan de Operaciones — IV Malackathon (Incidente en el GSEC)

> **Golden Rule**: 4 líneas de trabajo independientes trabajando en paralelo. Cada módulo debe obedecer estrictamente los contratos de API JSON definidos abajo sin renombrar campos ni alterar rutas.  
> **Cierre oficial cuestionario / oleadas**: Jueves 15/10/2026 a las 19:30 peninsular.

---

## 1. División Modular de los 4 Tracks (Autónomos y Completamente Desacoplados)

### Regla operativa de independencia

Cada track debe poder arrancar, probarse y demostrarse sin que otro track esté
terminado o ejecutándose. Ningún track importará código, base de datos,
fixtures privados o servicios vivos de otro track durante su desarrollo.

Los contratos de datos se conservarán como especificación documental y cada
track mantendrá sus propios mocks locales. La sustitución de mocks por
implementaciones reales ocurrirá únicamente en una **Fase 5 de Integración**,
posterior al trabajo paralelo.

### Track 1: Backend Go REST API Engine (Vlad - Antigravity)
- **Alcance**: Servidor HTTP en Go Fiber (`api-engine` en puerto `8080`), consultas SQL 100% parametrizadas (`?`) sobre DuckDB, autenticación con 2 roles (`analista` y `responsable`), endpoints REST inmutables (`/api/auth/login`, `/api/events`, `/api/stats/timeline`, `/api/alerts`, `PATCH /api/alerts/:id`, `/api/incident/graph`) y suite de tests unitarios (`go test ./...`).
- **Modo autónomo obligatorio**: Durante el desarrollo utilizará un repositorio
  local simulado (`MockTelemetryRepository`) y fixtures propios. El adaptador
  DuckDB (`DuckDBTelemetryRepository`) se conectará en la Fase 5, sin cambiar
  handlers ni contratos.
- **Salida de handoff**: binario/API arrancable, fixtures JSON, ejemplos
  `curl`, contrato de respuestas y tests HTTP. Vlad no esperará a la DuckDB de
  Adrián para validar su parte.
- **Bitácora Exclusiva**: [`docs/bitacoras/BITACORA_PARTE_1_VLAD.md`](file:///c:/Users/Alejandro/Desktop/SuitoCarpeta/Malackathon/docs/bitacoras/BITACORA_PARTE_1_VLAD.md).
- **Cero Dependencia**: Puede verificarse directamente con `curl` o `go test`.

### Track 2: Analyst Console Frontend (Artina - Codex)
- **Alcance**: Consola React + Vite + Zustand (`tactical-ui`), conexión a `http://localhost:8080`, pantalla de login de 2 roles, visor de línea temporal con 4 filtros (`user`, `host`, `source`, `from`/`to`), panel de triaje de alertas con notas de caso, grafo React Flow de movimiento lateral, mapa de calor MITRE ATT&CK, y aplicación estricta de la **Interfaz de Colores de Análisis de Ciberseguridad** (cero emojis, cero neon glows, cero `dangerouslySetInnerHTML`).
- **Modo autónomo obligatorio**: Durante el desarrollo utilizará un
  `MockApiClient` y fixtures locales para login, timeline, alertas, grafo y
  contención. El `HttpApiClient` se habilitará en la Fase 5. El frontend debe
  compilar y demostrarse con el backend apagado.
- **Salida de handoff**: build reproducible, tests de componentes, capturas,
  recorrido visual y lista de endpoints consumidos. Artina no esperará a Vlad
  para cerrar la UI.
- **Bitácora Exclusiva**: [`docs/bitacoras/BITACORA_PARTE_2_ARTINA.md`](file:///c:/Users/Alejandro/Desktop/SuitoCarpeta/Malackathon/docs/bitacoras/BITACORA_PARTE_2_ARTINA.md).
- **Cero Dependencia**: Fallback local integrado para operar sin backend levantado.

### Track 3: DuckDB Data Engine & Live Threat Hunting (Adrián - OpenCode)
- **Alcance**: Ingestión y mantenimiento de los 9.15M eventos en `incidente_gsec.duckdb`, creación de la vista obligatoria `VISTA_MUY_INTERESANTE`, enmascaramiento dinámico de datos sensibles TLP:RED (`inv_personas_objetivo_masked`), configuración de usuario evaluador `malackathon` (`Mlk.2026_xxxxxxx`), validación de `respuestas.json` (12/12) con el validador oficial, scripts de triaje para Oleada 1, 2 y 3 (`oleada1.json`, etc.).
- **Modo autónomo obligatorio**: Adrián es el único responsable de la base de
  datos, sus permisos, vistas, evidencias y entregables forenses. No debe
  adaptar DuckDB a la UI ni a la API durante su desarrollo.
- **Salida de handoff**: scripts reproducibles, consultas SQL, diagrama,
  evidencias de permisos y fixtures/snapshots JSON opcionales para la Fase 5.
- **Bitácora Exclusiva**: [`docs/bitacoras/BITACORA_PARTE_3_ADRIAN.md`](file:///c:/Users/Alejandro/Desktop/SuitoCarpeta/Malackathon/docs/bitacoras/BITACORA_PARTE_3_ADRIAN.md).
- **Cero Dependencia**: Base de datos autónoma y ejecutable localmente con Python y DuckDB.

### Track 4: Coordinación, Despliegue Público, CI/CD y Documentación Legal (Suito - Antigravity & Cursor Pro)
- **Alcance**: Creación y sincronización del repositorio oficial privado con los jueces (`SergioCyber` y `alegp-google`), pipeline CI/CD en `.github/workflows/ci-console.yml`, despliegue accesible con túnel seguro (Cloudflare Tunnel o ngrok), redacción de `ENTREGA.md` (modelo STRIDE y diagramas C4), elaboración de los 3 documentos en `informe/` (Informe Técnico 6p, Resumen Ejecutivo 1p, Plan de Respuesta y Notificación INCIBE/AEPD 2p), y **consolidación final de las bitácoras en `BITACORA.md`**.
- **Modo autónomo obligatorio**: Suito trabajará con plantillas,
  placeholders, mocks y checks de estructura. No publicará URL ni afirmará
  disponibilidad hasta la Fase 5. La documentación legal será un borrador de
  tabletop, no una notificación enviada.
- **Salida de handoff**: documentación institucional, runbook, pipeline,
  checklist, matriz de riesgos y registro de decisiones. Suito no bloqueará a
  los otros tracks.
- **Bitácora Exclusiva**: [`docs/bitacoras/BITACORA_PARTE_4_SUITO.md`](file:///c:/Users/Alejandro/Desktop/SuitoCarpeta/Malackathon/docs/bitacoras/BITACORA_PARTE_4_SUITO.md).
- **Cero Dependencia**: Gobierna la integración continua y el cumplimiento normativo.

### Fase 5: Integración controlada (posterior al trabajo paralelo)

Esta fase no pertenece a ningún track individual. El equipo la ejecuta después
de que los cuatro handoffs estén listos:

1. comparar contratos y decidir el adaptador;
2. sustituir mocks por implementaciones reales;
3. ejecutar pruebas end-to-end;
4. levantar Docker Compose;
5. comprobar login, timeline, alertas, grafo y contención;
6. abrir y validar el túnel HTTPS;
7. generar capturas finales y congelar la entrega.

Si una integración falla, cada track vuelve a su mock local. No se modifica
silenciosamente la responsabilidad de otro compañero.

---

## 2. Protocolo de Bitácoras Paralelas (Zero Git-Conflict Rule)

Para impedir colisiones de fusión en Git (`merge conflicts`) provocadas por 4 modelos/desarrolladores concurrentes:
1. **Regla de Oro**: Ningún miembro edita directamente la bitácora de otro compañero ni el archivo raíz `BITACORA.md` durante el desarrollo activo.
2. Cada parte dispone de un archivo exclusivo en `docs/bitacoras/`:
   - Vlad -> `BITACORA_PARTE_1_VLAD.md`
   - Artina -> `BITACORA_PARTE_2_ARTINA.md`
   - Adrián -> `BITACORA_PARTE_3_ADRIAN.md`
   - Suito -> `BITACORA_PARTE_4_SUITO.md`
3. **Contenido Obligatorio en Cada Bitácora**:
   - Marcas temporales UTC de cada hallazgo.
   - Hipótesis formuladas y descartadas.
   - Evidencias del caso (hashes, consultas SQL, IDs de evento, IPs, puertos).
   - Acciones técnicas tomadas según el escenario descrito en el ENUNCIADO.
4. **Consolidación Oficial**: Antes del cierre (19:30 peninsular), Suito une cronológicamente las 4 bitácoras en el fichero final `BITACORA.md` para el jurado.

---

## 3. Estándar Visual: Interfaz de Colores de Análisis de Ciberseguridad

Todo el frontend y los informes deben ceñirse rigurosamente a la guía [`docs/paleta_ciberseguridad_soc.md`](file:///c:/Users/Alejandro/Desktop/SuitoCarpeta/Malackathon/docs/paleta_ciberseguridad_soc.md):
- **Superficies Mate Anti-Fatiga**: Canvas `#131314` (Google Dark Surface), tarjetas `#1e1f20`, hover `#282a2c`, bordes `#3c4043`.
- **Acentos de Severidad NIST / Google SecOps**:
  - `CRITICAL / ATTACK`: `#f28b82` (Coral mate, fondo `rgba(242, 139, 130, 0.12)`).
  - `HIGH / ISOLATION`: `#fdd663` (Ámbar táctico, fondo `rgba(253, 214, 99, 0.12)`).
  - `MEDIUM / INVESTIGATION`: `#8ab4f8` (Azul técnico, fondo `rgba(138, 180, 248, 0.12)`).
  - `RESOLVED / NOMINAL`: `#81c995` (Verde salvia, fondo `rgba(129, 201, 149, 0.12)`).
- **Prohibiciones Terminantes**: Cero emojis, cero brillos neón, cero degradados pesados, cero `dangerouslySetInnerHTML`.

---

## 4. Contratos Inmutables de la API (Puerto 8080)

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
- **Seguridad**: Consultas parametrizadas obligatorias (`?`). Jamás concatenar strings.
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
      { "timestamp": "2026-09-17T00:00:00Z", "total_events": 312450, "anomaly_score": 0.92, "alerts_count": 8 },
      { "timestamp": "2026-09-21T00:00:00Z", "total_events": 410200, "anomaly_score": 0.95, "alerts_count": 12 },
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

## 5. Estado de CI/CD y Verificación de Puertas de Seguridad

El pipeline `.github/workflows/ci-console.yml` ya está integrado y configurado:
- Puerta 1: `python3 starter-kit/validar_respuestas.py respuestas.json` (Validado con 0 errores).
- Puerta 2: Compilación de `tactical-ui` con `npm run build` (0 errores TypeScript).
- Puerta 3: Análisis estático de seguridad SAST anti-XSS prohibiendo `dangerouslySetInnerHTML`.
- Puerta 4: Compilación y test del backend Go con `go test -v ./...`.
