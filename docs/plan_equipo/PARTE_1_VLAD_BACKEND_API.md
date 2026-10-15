# Tarea Parte 1 — Vlad (Antigravity): Backend Go REST API Engine

> **Objetivo**: Desarrollar y servir una API REST autónoma de alto rendimiento en Go Fiber (`api-engine` escuchando en el puerto `8080`), validada primero con un repositorio simulado y preparada para consumir mediante adaptador la base de datos `incidente_gsec.duckdb` de Adrián en la Fase 5, garantizando autenticación por roles, consultas 100% parametrizadas (anti-inyección SQL) y cumplimiento estricto de los contratos JSON.
> **Directorio de trabajo principal**: `gsec-soc-platform/api-engine/`  
> **Repositorio de desarrollo**: `MockTelemetryRepository` con fixtures locales; DuckDB se conecta mediante adaptador en la Fase 5
> **Modelo de IA**: Antigravity (Google DeepMind)  
> **Bitácora Exclusiva Asignada**: [`docs/bitacoras/BITACORA_PARTE_1_VLAD.md`](file:///c:/Users/Alejandro/Desktop/SuitoCarpeta/Malackathon/docs/bitacoras/BITACORA_PARTE_1_VLAD.md)

---

## 0. Autonomía del track

Este track se desarrolla sin depender de Adrián, Artina ni Suito. Durante el
desarrollo, la API debe utilizar un `MockTelemetryRepository` y fixtures
locales propios. La conexión con DuckDB se implementará después mediante un
`DuckDBTelemetryRepository`, sin cambiar handlers ni contratos.

El handoff de Vlad debe incluir un servidor arrancable, fixtures JSON, ejemplos
`curl`, contrato de respuestas y tests HTTP. La API debe poder demostrarse con
el resto del equipo apagado.

## 1. Misión Principal

Adrián se encarga de la ingestión masiva de DuckDB, las vistas obligatorias (`VISTA_MUY_INTERESANTE`) y el enmascaramiento TLP:RED. **Tu responsabilidad se concentra en el Motor de API en Go (Reto 2)** siguiendo estrictamente [`docs/plan_equipo/ESPECIFICACION_TECNICA_ROLES_BACKEND_FRONTEND.md`](file:///c:/Users/Alejandro/Desktop/SuitoCarpeta/Malackathon/docs/plan_equipo/ESPECIFICACION_TECNICA_ROLES_BACKEND_FRONTEND.md):
1. **Servidor HTTP Go Fiber en Puerto 8080**:
   - Escuchar en `0.0.0.0:8080` (o `localhost:8080`) con CORS habilitado para `http://localhost:5173`.
2. **Autenticación y Middleware RBAC (`POST /api/auth/login`)**:
   - Soporte para credenciales oficiales:
     - `analista` / `Analista_GSEC.2026` (Rol: `analista`, permisos de lectura de eventos y triaje a `en_investigacion`).
     - `responsable` / `Lead_GSEC.2026` (Rol: `responsable`, permisos completos, cierre de alertas `cerrada` y mitigación SOAR).
   - Generación de token de sesión o JWT devuelto en la respuesta JSON.
   - **Middleware `RequireRole`**: Validar cabecera `Authorization: Bearer <token>` o `X-User-Role`.
     - Si `analista` intenta `PATCH /api/alerts/:id` con `status: "cerrada"` -> Devolver **403 Forbidden**.
     - Si `analista` intenta `POST /api/containment` -> Devolver **403 Forbidden**.
3. **Explorador de Telemetría Filtrable (`GET /api/events`)**:
   - Lectura de eventos desde DuckDB o vistas analíticas con soporte para 4 parámetros query del enunciado: `user`, `host`, `source`, `from`, `to`, `limit` (default 50), `offset` (default 0).
   - **CRÍTICO DE SEGURIDAD**: Todas las consultas SQL a DuckDB **deben usar parámetros preparados (`?`)**. Jamás concatenar cadenas (`fmt.Sprintf("... WHERE user = '%s'", u)`) para evitar que el jurado descuente puntos por SQL Injection.
4. **Agregación Temporal de Volumen (`GET /api/stats/timeline`)**:
   - Devolver conteos agregados por buckets temporales (días u horas) para alimentar el DVR scrubber y detectar los picos anómalos (11/09 balizamiento inicial, 17/09 movimiento lateral, 21/09 exfiltración 1.38 GB, 05/10 ransomware).
5. **Triaje de Alertas y Notas (`GET /api/alerts`, `PATCH /api/alerts/:id` y `POST /api/alerts/:id/notes`)**:
   - Almacenar y actualizar el estado de las alertas (`nueva`, `en_investigacion`, `cerrada`) y el historial de notas añadidas por los analistas.
   - Persistir este estado en un almacén separado (`data/triage.json` o SQLite) sin modificar las tablas de DuckDB de Adrián.
6. **Grafo de Movimiento Lateral y MITRE (`GET /api/incident/graph`)**:
   - Servir la topología de nodos y aristas con las técnicas MITRE ATT&CK identificadas.
7. **Contención Activa SOAR (`POST /api/containment`)**:
   - Solo ejecutable por el rol `responsable` (403 Forbidden para analista).
8. **Suite de Pruebas Automatizadas (`go test ./...`)**:
   - Garantizar que todos los tests unitarios pasen en el pipeline de GitHub Actions (`ci-console.yml`).
9. **Mantenimiento de Bitácora Personal**:
   - Registrar cada hito de desarrollo y correlación del caso del ENUNCIADO en `docs/bitacoras/BITACORA_PARTE_1_VLAD.md`. No toques los archivos de otros compañeros.

---

## 2. Gestión de Bitácora y Casos del ENUNCIADO a Documentar

Cada vez que implementes o verifiques una ruta, añade una entrada en `docs/bitacoras/BITACORA_PARTE_1_VLAD.md` con timestamp UTC describiendo:
- **Paciente Cero y Vector**: Cómo la API responde ante consultas de `user=lgarcia` y `host=ws-mal-017` mostrando la ejecución inicial del phishing el 11/09.
- **Canal C2**: Tráfico proxy hacia `api.telemetry-sync.example` (34.298 peticiones) comenzando a las 07:20:00 UTC.
- **Acceso a LSASS**: Evento ID 4656/4663 con máscara `0x1010` sobre `lsass.exe` que roba la cuenta `adm_lab`.
- **Movimiento Lateral y Backup Intel**: Acceso SMB a `srv-files-01` y lectura de `backup_intel.ps1` con la cuenta `svc_intel_backup`.
- **Exfiltración Masiva**: Agregación de 184.230 registros y 1.38 GB (276 partes de 5 MB) transferidos a `files.cloudbox-storage.example`.
- **Ransomware Malaka Locker**: 25 equipos infectados con `malaka_svc.exe` el 05/10 hasta la contención a las 02:58 UTC.

---

## 3. Interfaz de Colores de Ciberseguridad (Data Engine / API)

Al retornar payloads JSON que contengan colores de severidad o metadatos de taxonomía, adhiérete a [`docs/paleta_ciberseguridad_soc.md`](file:///c:/Users/Alejandro/Desktop/SuitoCarpeta\Malackathon\docs\paleta_ciberseguridad_soc.md):
- `critical`: Coral Rojo `#f28b82` (Malaka Locker, LSASS dump).
- `high`: Ámbar `#fdd663` (Aislamiento eBPF, sospecha de exfiltración).
- `medium`: Azul Técnico `#8ab4f8` (Técnicas MITRE, auditoría nominal).
- `low`: Gris / Metadato `#9aa0a6` (IPs de inventario, tickets).
- `resolved`: Verde Salvia `#81c995` (Incidente mitigado).

---

## 4. Contratos Inmutables de la API (Puerto 8080)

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

### B. Explorador de Telemetría: `GET /api/events`
- **Query Params**: `?user=&host=&source=&from=2026-09-11T00:00:00Z&to=2026-10-15T23:59:59Z&limit=50&offset=0`
- **Implementación Segura con Parámetros**:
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

---

## 5. Checklist Paso a Paso para Vlad

- [ ] **Paso 1**: Registrar el inicio de jornada en `docs/bitacoras/BITACORA_PARTE_1_VLAD.md`.
- [ ] **Paso 2**: Asegurar CORS para `http://localhost:5173`.
- [ ] **Paso 3**: Implementar el controlador `POST /api/auth/login` con roles `analista` y `responsable`.
- [ ] **Paso 4**: Implementar el controlador `GET /api/events` con consultas preparadas anti-SQLi.
- [ ] **Paso 5**: Implementar `GET /api/stats/timeline`, `GET /api/alerts`, `PATCH /api/alerts/:id` y `GET /api/incident/graph`.
- [ ] **Paso 6**: Ejecutar `go test -v ./...` y verificar 100% PASS.
- [ ] **Paso 7**: Actualizar `BITACORA_PARTE_1_VLAD.md` con las evidencias de las pruebas.

## 6. Handoff y criterios de aceptación independientes

- [ ] La API arranca sin `incidente_gsec.duckdb`.
- [ ] Los fixtures locales cubren login, eventos, timeline, alertas, grafo y
  contención.
- [ ] `go test ./...` prueba handlers con el repositorio mock.
- [ ] Las consultas parametrizadas quedan cubiertas por tests anti-SQLi.
- [ ] La conexión con la base de Adrián queda aislada detrás de una interfaz.
- [ ] Se entrega una lista de endpoints consumibles por Artina, sin exigir que
  Artina ejecute el backend durante su desarrollo.
