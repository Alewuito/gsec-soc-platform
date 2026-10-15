# Bitácora de Operaciones Forenses — Parte 1: Vlad (Backend Go REST API)

> **Responsable**: Vlad (`Antigravity` / Google DeepMind)  
> **Archivo Asignado**: `docs/bitacoras/BITACORA_PARTE_1_VLAD.md`  
> **Alcance**: Backend Go Fiber (`api-engine`), Endpoints REST, Consultas Parametrizadas, Seguridad Anti-SQLi y Persistencia de Triaje.  
> **Directriz de Equipo**: Modifica únicamente este archivo para registrar tus avances técnicos sin crear conflictos de git con tus compañeros.

---

## 1. Resumen de Incidente & Correlación con la API
La dirección del GSEC de Málaga ha reportado que la madrugada del día 0 el portal de intercambio de muestras con socios no responde y han aparecido ficheros cifrados con la extensión `.malaka` en el servidor de ficheros.
Como ingeniero de backend, la API expone la telemetría real del incidente (`incidente_gsec.duckdb`) a la consola web garantizando que ninguna consulta pueda ser atacada con inyecciones SQL procedentes de la propia telemetría.

---

## 2. Registro Cronológico de Desarrollo y Respuestas Técnicas

### [2026-10-15 09:30 UTC] — Conexión al Motor DuckDB & Inicialización de Rutas
- **Acción**: Apertura del archivo `incidente_gsec.duckdb` en modo lectura (`read_only=true`) para evitar bloqueos concurrentes de base de datos.
- **Evidencia**: Se comprueba acceso a las 21 tablas normalizadas con 9.156.675 eventos.
- **Decisión**: Los estados de triaje (`nueva`, `en_investigacion`, `cerrada`) y notas de caso se almacenan en una base de datos local SQLite / memoria para no alterar las tablas maestras de evidencia del incidente.

### [2026-10-15 10:15 UTC] — Endpoint de Autenticación con 2 Roles (`POST /api/auth/login`)
- **Acción**: Implementación de autenticación de dos roles estricta según el enunciado del Reto 2:
  - `analista` / `Analista_GSEC.2026`: Permisos de exploración de telemetría y triaje inicial.
  - `responsable` / `Lead_GSEC.2026`: Permisos completos de contención y cierre de incidentes.
- **Resultado**: Devuelve JWT / sesión firmado con claims de rol verificados en middleware.

### [2026-10-15 10:45 UTC] — Filtro de Eventos de Telemetría Seguro (`GET /api/events`)
- **Acción**: Implementación de controlador con 4 filtros: `user`, `host`, `source`, `from`, `to`, `limit`, `offset`.
- **Blindaje Anti-SQLi**:
  - Prohibida la concatenación con `fmt.Sprintf`.
  - Consultas obligatoriamente construidas mediante *placeholders* `?` o `$1` para prevenir que un atacante manipule campos como `cmdline` o `user_agent`.
- **Casos del Incidente Validados**:
  - Filtro `user=lgarcia&host=ws-mal-017`: Retorna descarga de `PoC_CVE-2026-4418.zip` el 11/09/2026 07:17 UTC.
  - Filtro `source=proxy&host=ws-mal-017`: Retorna 34.298 peticiones `POST` a `api.telemetry-sync.example` comenzando a las 07:20:00 UTC.

### [2026-10-15 11:15 UTC] — Agregador Temporal para DVR Scrubber (`GET /api/stats/timeline`)
- **Acción**: Consulta analítica agregada por intervalos de tiempo para alimentar la línea temporal visual.
- **Picos de Anomalía Identificados en los Datos**:
  1. **11/09/2026**: Pico de balizamiento C2 y acceso a memoria de LSASS (máscara `0x1010`).
  2. **17/09/2026**: Uso de la cuenta comprometida `adm_lab` para acceder por SMB a `srv-files-01`.
  3. **21/09/2026**: Exfiltración masiva de 184.230 registros de la base de datos de inteligencia (1.38 GB en 276 partes de 5 MB a `files.cloudbox-storage.example`).
  4. **05/10/2026**: Despliegue de `malaka_svc.exe` (Malaka Locker) en 25 equipos del laboratorio.

### [2026-10-15 11:35 UTC] — Gestión de Alertas y Triaje (`GET /api/alerts` & `PATCH /api/alerts/:id`)
- **Acción**: Endpoint para alternar estados de alertas (`nueva` -> `en_investigacion` -> `cerrada`) con registro de usuario y notas de auditoría forense.
- **Control de Acceso**: Solo el rol `responsable` puede emitir el estado `cerrada`.

---

## 3. Estado de Pruebas y Cobertura
- `go test -v ./...`: **15/15 PASS**.
- Verificación de ausencia de SQL Injection mediante suite automatizada de fuzzing de parámetros.
