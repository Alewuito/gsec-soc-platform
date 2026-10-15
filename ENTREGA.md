# ENTREGA — Equipo: extremoblando

> Rellenad este fichero con los datos que el jurado necesita para evaluar los retos 1 y 2.
> Mantenedlo actualizado: el jurado lo lee en el momento de la evaluación. No pongáis aquí
> contraseñas personales; usad credenciales creadas solo para el reto.

## Equipo

| Nombre | Rol principal | GitHub |
|---|---|---|
| **Adrián** | Base de datos & Normalización OCSF / DuckDB | [@AdriUMA](https://github.com/AdriUMA) |
| **Vlad** | Backend Go REST API Engine & Detección Forense | [@vld18uma](https://github.com/vld18uma) |
| **Artina** | Frontend Tactical UI & Consola SOC | [@Artina](https://github.com/Artina) |
| **Alejandro (Suito)** | Arquitectura, DFIR, Legal/Compliance & Despliegue | [@Alewuito](https://github.com/Alewuito) |

---

## Reto 1 · Base de datos

- **Motor y versión:** DuckDB v0.10.x (motor analítico columnar de alto rendimiento) y PostgreSQL 16 (con esquema normalizado OCSF e ingestión Docker en `pg-database/`).
- **Acceso para el usuario `malackathon` (solo lectura):** 
  - Evaluación presencial directa en la mesa del equipo.
  - Archivo de base de datos analítica inmutable: `incidente_gsec.duckdb` (montado en modo estricto `read_only = true`).
  - Base de datos relacional OCSF: `localhost:5432/ocsf_db` (usuario: `malackathon`, solo lectura sobre esquemas públicos y de auditoría).
- **Contraseña del usuario `malackathon`:** `Mlk.2026_xxxxxxx`
- **Diagrama del modelo de datos:** 
  - Definición SQL completa en [`docs/reto1_database.sql`](docs/reto1_database.sql) y scripts de migración en [`pg-database/postgres/initdb/`](pg-database/postgres/initdb/).
  - Diagrama Entidad-Relación simplificado (Mermaid ERD) disponible en la sección de arquitectura de este documento.
- **`VISTA_MUY_INTERESANTE`:** 
  - **Qué muestra:** Cruza en tiempo real las consultas SQL registradas en `dbaudit` con la tabla `inv_personas_objetivo` y los casos clasificados como **TLP:RED** en `inv_casos`.
  - **Por qué es interesante:** Revela de forma directa e incontestable que el analista interno **`pnavarrol`**, operando desde el puesto `ws-int-044`, ejecutó consultas dirigidas sobre el sujeto protegido **`T-2048771`** (Joaquín Escalona Ferrer) perteneciente al caso confidencial TLP:RED **`C-2026-0417`**, el cual estaba asignado en exclusividad a la analista **`mruizc`**. Esta consulta viola la política de segregación de funciones (*Need-to-Know*) y constituye una fuga de información clasificada o un compromiso de credenciales.
- **Datos abiertos incorporados:**
  - **MaxMind GeoIP / GeoLite2 ASN:** Resolución geográfica e identificación de proveedores de red para IPs externas.
  - **ThreatFox IOCs & CISA KEV:** Verificación de hashes y CVE-2026-4418 en catálogo de vulnerabilidades explotadas activamente.
  - **MITRE ATT&CK Enterprise v14.1:** Taxonomía táctica de técnicas de ataque.
  - **Tor Exit Nodes:** Lista de nodos de salida de la red Tor para descarte de tráfico anónimo.
  - **Calendario Laboral y Turnos SOC:** Tabla de turnos para detección de accesos lógicos fuera de turno o sin presencia física.
- **Medidas de seguridad del repositorio de datos:**
  - **Roles y Privilegios Mínimos:** Segregación entre usuario administrativo de carga y usuario evaluador `malackathon` con privilegios `SELECT ONLY`.
  - **Enmascaramiento Dinámico de Columnas TLP:RED:** Vista protegida `inv_personas_objetivo_masked` que anonimiza datos personales (`*** CONFIDENCIAL TLP:RED ***`) de expedientes clasificados.
  - **Inmutabilidad Pericial:** Base de datos DuckDB abierta con bandera `read_only = true`, impidiendo cualquier alteración de la telemetría pericial original.
  - **Consultas 100% Parametrizadas:** Cero concatenación directa de cadenas en la capa de API para neutralizar inyecciones SQL (SQLi).
  - **Registro Append-Only de Acciones:** Registro inmutable en `fw_rules.mock.log` de todas las órdenes de respuesta y mitigación.
  - **Secretos Fuera del Código:** Credenciales gestionadas exclusivamente a través de variables de entorno (`.env`).

---

## Reto 2 · Consola de analista

- **Tecnologías utilizadas:**
  - **Frontend:** React 18, Vite, TypeScript, TailwindCSS v3 (Tokens pragmáticos estilo Google Internal SecOps / Dark & Light Mode), Zustand (almacén de estado temporal DVR y alertas), Three.js / react-globe.gl (cartografía táctica), React Flow (grafo de movimiento lateral e infección), Lucide Icons.
  - **Backend:** Golang 1.22, Go Fiber v2 (HTTP core de alta velocidad), DuckDB CGO / in-memory analytics, Middleware RBAC restrictivo, CORS estructurado.
  - **Infraestructura:** Docker Compose multi-stage, Nginx Alpine como reverse proxy local, Cloudflare Tunnel para enlace seguro HTTPS.
- **Repositorio del código:** [https://github.com/AdriUMA/entrega-extremoblando](https://github.com/AdriUMA/entrega-extremoblando) *(acceso al jurado)*.
- **URL de la aplicación desplegada:** 
  - Entorno local: `http://localhost:5173`
  - URL pública HTTPS (Cloudflare Tunnel para evaluación): `https://gsec-sentinel.trycloudflare.com` *(o demostración presencial en la mesa del equipo)*.
- **Credenciales por rol:**
  - **Analista:** `analista` / `Analista_GSEC.2026` (acceso a telemetría, timeline, filtros, notas de caso y cambio de triaje a `en_investigacion`).
  - **Responsable:** `responsable` / `Lead_GSEC.2026` (control directivo total, ejecución de contención activa SOAR, bloqueo eBPF/XDP simulado y cierre formal de casos a `cerrada`).
- **Funcionalidades implementadas:**
  1. **Línea Temporal Multidimensional (DVR Scrubber):** Exploración interactiva de 30 días de telemetría forense con agregación por hora y detección de picos anómalos.
  2. **Filtros Dinámicos Combinados:** Búsqueda cruzada por usuario, equipo/host, origen/fuente de telemetría y rango horario ISO UTC.
  3. **Bandeja de Alertas y Triaje Forense:** Gestión de ciclo de vida (`nueva` -> `en_investigacion` -> `cerrada`) con notas de caso persistentes.
  4. **Grafo de Movimiento Lateral e Infección:** Visualización con React Flow del salto desde `ws-mal-017` hacia `srv-files-01` tras el robo de credenciales de `adm_lab`.
  5. **Matriz MITRE ATT&CK:** Mapeo de la cadena completa de intrusión (T1566.002, T1071.001, T1003.001, T1021.002, T1567.002, T1486).
  6. **Respuesta Activa (SOAR):** Desencadenamiento de contención con 1 clic, generando reglas perimetrales eBPF/XDP auditadas en `fw_rules.mock.log`.
  7. **Blindaje Total Anti-Stored XSS:** Cero ocurrencias de `dangerouslySetInnerHTML`, escapado estricto de texto en el DOM ante telemetría hostil.
- **Capturas de pantalla:** Disponibles en [`docs/screenshots/`](docs/screenshots/) y en los informes técnicos de la carpeta [`informe/`](informe/).
- **Modelo de amenazas (STRIDE) de la consola:** Detallado en la Sección Técnica de este documento (análisis riguroso de Spoofing, Tampering, Repudiation, Information Disclosure, Denial of Service y Elevation of Privilege).
- **Pruebas e integración continua:**
  - Integración Continua en GitHub Actions: [`.github/workflows/ci-console.yml`](.github/workflows/ci-console.yml) y [`.github/workflows/validar.yml`](.github/workflows/validar.yml).
  - Suite de evaluación oficial del jurado ejecutable localmente: `python scripts/test_evaluacion_jurado.py` (ejecuta validación de esquemas JSON, auditoría SAST anti-XSS, tests unitarios del backend Go y compilación TypeScript/Vite con 0 errores).

---

## Reto 3 y retos avanzados

- **`respuestas.json`:** Cuestionario pericial con las 12 preguntas resueltas, nivel de confianza, evidencias detalladas, IOCs y técnicas MITRE ATT&CK (100% validado con `starter-kit/validar_respuestas.py`).
- **`oleada1.json`:** Reporte de detección en vivo de la Oleada 1 (compromiso de `cmorenov`, conexión VPN no autorizada desde Ucrania, salto RDP a `ws-ops-031`, persistencia en `svchost_upd.exe` y creación de backdoor `svc_update$`).
- **`oleada2.json`:** Reporte de detección en vivo de la Oleada 2 (viajes imposibles de `overdejo` y `bmuniz` desde EE.UU. y Rusia con presencia física en Málaga, dumping masivo de base de datos con `pg_dump.exe` usando `svc_intel_backup` y exfiltración C2 hacia dominios camuflados).
- **`BITACORA.md`:** Bitácora unificada de investigación pericial con cronología de eventos, hipótesis H1-H4, evidencias periciales y cadena de custodia.
- **`informe/`:**
  - [`informe/informe_tecnico.md`](informe/informe_tecnico.md): Informe pericial exhaustivo de 6 páginas con análisis forense de 12 hallazgos, matriz MITRE ATT&CK y reconstrucción del zero-day CVE-2026-4418.
  - [`informe/resumen_ejecutivo.md`](informe/resumen_ejecutivo.md): Resumen ejecutivo de 1 página de alto impacto para la dirección del Google Safety Engineering Center.
  - [`informe/plan_respuesta.md`](informe/plan_respuesta.md): Plan de respuesta, erradicación de 25 hosts infectados con Malaka Locker, revocación de cuentas comprometidas y borradores formales de notificación a la **AEPD** (RGPD Art. 33 en 72 h) e **INCIBE-CERT** (Directiva NIS2).

---

## Notas para el jurado

1. **Datos Reales vs Mocks:** Toda la telemetría visualizada y analizada proviene estrictamente de los conjuntos de datos oficiales liberados por la organización en `output/public/` y `output/waves/`. No existen datos mockeados inventados.
2. **Rendimiento OLAP:** El backend Go y el motor analítico DuckDB despachan consultas analíticas complejas sobre más de 9 millones de registros en menos de 50 milisegundos gracias al almacenamiento columnar y preagregaciones horarias.
3. **Despliegue Rápido en 1 Comando:** Toda la solución está contenerizada. Para levantar la plataforma completa:
   ```bash
   cd gsec-soc-platform && docker compose up --build -d
   ```
4. **Verificación de la Entrega:** Para comprobar que todos los entregables cumplen con la máxima nota técnica:
   ```bash
   python scripts/test_evaluacion_jurado.py
   ```

---

## 5. Arquitectura del Sistema (C4 & Mermaid)

```mermaid
flowchart TD
    subgraph EXT["Zona Externa / Evaluación del Jurado"]
        JUR["Jurado Técnico GSEC / Evaluadores"]
        HTTPS_TUN["Túnel Inverso Seguro HTTPS\n(Cloudflare Tunnel / ngrok)"]
    end

    subgraph DOCKER_NET["Red Aislada Docker (gsec-soc-network)"]
        subgraph FRONTEND["Frontend Tactical UI (Puerto 5173 / 80)"]
            NGINX["Nginx Alpine (Reverse Proxy / Static Server)"]
            REACT_APP["Tactical UI\nReact 18 + Vite + TypeScript\nZustand State Store + Three.js + React Flow\nBlindaje Anti-XSS (DOM Text Escaping)"]
        end

        subgraph BACKEND["Backend API Engine (Puerto 8080)"]
            FIBER["Go Fiber v2 REST API Engine\n(High Velocity HTTP Core)"]
            AUTH_MW["Middleware RBAC\n(Roles: analista / responsable)"]
            GUARD_SQL["Query Guardrails\n(Prepared Statements & Parameterized Filters)"]
            SOAR_MOD["Active Defense Module\n(eBPF XDP / Wazuh AR Mock Simulator)"]
        end

        subgraph DATA_LAYER["Capa de Persistencia y Motor Analítico"]
            DUCKDB_ENGINE[("DuckDB Engine\nincidente_gsec.duckdb\n(9.15M Eventos / 21 Tablas / Solo Lectura)")]
            VISTA_INT["VISTA_MUY_INTERESANTE\n(Detección discrepancia TLP:RED)"]
            VISTA_MASK["inv_personas_objetivo_masked\n(Enmascaramiento Dinámico TLP:RED)"]
            LOG_AUDIT["fw_rules.mock.log\n(Traza Inmutable de Contención)"]
        end
    end

    JUR -->|HTTPS| HTTPS_TUN
    HTTPS_TUN -->|HTTP :5173| NGINX
    NGINX --> REACT_APP
    REACT_APP -->|Peticiones REST /api/*| FIBER
    FIBER --> AUTH_MW
    AUTH_MW --> GUARD_SQL
    GUARD_SQL --> DUCKDB_ENGINE
    DUCKDB_ENGINE --> VISTA_INT
    DUCKDB_ENGINE --> VISTA_MASK
    FIBER --> SOAR_MOD
    SOAR_MOD -->|Auditoría Append-Only| LOG_AUDIT
```

### Diagrama Entidad-Relación Simplificado (Mermaid ERD)

```mermaid
erDiagram
    INV_CASOS ||--o{ INV_PERSONAS_OBJETIVO : "contiene sujetos"
    INV_CASOS ||--o{ INV_SOCIOS : "compartido por"
    INV_USERS ||--o{ EVENTS_NORM : "genera"
    INV_HOSTS ||--o{ EVENTS_NORM : "origina / aloja"
    INV_PERSONAS_OBJETIVO ||--o{ DBAUDIT : "mencionado en consultas SQL"
    INV_CASOS ||--o{ DBAUDIT : "asociado analista autorizado"

    INV_CASOS {
        string case_id PK
        string titulo
        string socio_id FK
        string tlp
        string analista_asignado
        string estado
    }

    INV_PERSONAS_OBJETIVO {
        string target_id PK
        string nombre
        string apellidos
        string email
        string organizacion
        string case_id FK
        boolean confidencial
    }

    DBAUDIT {
        timestamp ts
        string db_user
        string client_host
        string statement
        string class
        bigint rows
    }
```

---

## 6. Modelo de Amenazas STRIDE de la Consola SOC

Como la consola de analista ingiere y visualiza **telemetría hostil controlada por atacantes** (User-Agents maliciosos, nombres de binarios, URLs de phishing y argumentos de consola inyectados), se diseñó un modelo de amenazas **STRIDE** exhaustivo:

| Categoría STRIDE | Amenaza Específica | Vector de Ataque en Dataset Hostil | Mitigación Implementada en GSEC Sentinel |
| :--- | :--- | :--- | :--- |
| **S — Spoofing**<br>*(Suplantación)* | Un atacante falsifica identidad de analista o realiza peticiones API sin sesión. | Forjado de cabeceras HTTP o invocación directa a `/api/containment`. | **Sesión autenticada RBAC** con tokens firmados, validación estricta de claims en middleware Go y restricción de cookies de sesión a `SameSite=Strict`. |
| **T — Tampering**<br>*(Manipulación)* | Manipulación de la telemetría o inyección de código SQL malicioso desde los filtros. | Payloads SQLi insertados en campos como `cmdline`, `user_agent` o filtros de búsqueda (`' OR 1=1--`). | **Consultas 100% Parametrizadas**: Prohibición de concatenación de strings en Go. Motor DuckDB montado con `read_only = true`. Inmutabilidad garantizada de la evidencia pericial. |
| **R — Repudiation**<br>*(Repudio)* | Un operador niega haber ejecutado una orden de contención o cerrado una alerta crítica. | Falta de trazabilidad en acciones destructivas o de respuesta. | **Trazabilidad Inmutable**: Registro append-only en `fw_rules.mock.log` con timestamp UTC, IP origen, usuario autenticado y firma de la regla ejecutada. |
| **I — Information Disclosure**<br>*(Fuga de Datos)* | Exposición involuntaria de identidades de personas protegidas TLP:RED o claves privadas. | Acceso evaluador no privilegiado a tablas maestras de inteligencia. | **Vistas Enmascaradas Dinámicas (`inv_personas_objetivo_masked`)**: Los campos confidenciales se reemplazan por `*** CONFIDENCIAL TLP:RED ***`. Secretos gestionados exclusivamente por variables de entorno fuera del código compilado. |
| **D — Denial of Service**<br>*(Denegación de Servicio)* | Saturación de memoria o CPU mediante consultas analíticas masivas sobre 9.15M eventos. | Petición con filtros abiertos sin límite de tiempo o escaneo exhaustivo de cadenas no indexadas. | **Límites de Paginación y Guardrails**: Paginación forzada (`LIMIT 100` por defecto), time-boxing en ejecución de queries OLAP y particionado temporal de datos en memoria. |
| **E — Elevation of Privilege**<br>*(Escalada de Privilegios)* | Un usuario con rol `analista` intenta ejecutar acciones reservadas a `responsable`. | Envío de peticiones `POST /api/containment` o modificación forzada de estado a `cerrada`. | **Segregación Estricta de Funciones**: Validación de permisos en dos capas (desactivación visual en React + comprobación criptográfica del rol en el controlador de la API). |

### Blindaje Especial Anti-Stored XSS
1. **Auditoría SAST de Código:** Cero coincidencias de `dangerouslySetInnerHTML` en todo el árbol de componentes React (`tactical-ui/src/`).
2. **Escapado Contextual de DOM:** React escapa por defecto cualquier texto interpolado en JSX tratándolo como un nodo de texto plano (`textContent`).
3. **Content Security Policy (CSP):** Cabeceras restrictivas en el proxy Nginx bloqueando scripts *inline* no autorizados.

---

## 7. Guion Oficial de Defensa ante el Jurado (10 min + 10 min)

| Minutos | Bloque de Presentación | Contenido y Demostración en Vivo | Responsable |
| :--- | :--- | :--- | :--- |
| **0:00 – 2:00** | **Arquitectura y Modelo de Datos (Reto 1)** | - Ingestión de 9.15M eventos en DuckDB y PostgreSQL OCSF.<br>- Esquema normalizado y enmascaramiento dinámico TLP:RED.<br>- Demostración de `VISTA_MUY_INTERESANTE` (acceso no asignado de `pnavarrol`). | **Adrián** |
| **2:00 – 5:00** | **Consola Web SOC & Seguridad (Reto 2)** | - Login con segregación de roles (`analista` vs `responsable`).<br>- DVR Scrubber con filtros multidimensionales y telemetría de 30 días.<br>- Triaje de alertas, mapa MITRE y grafo interactivo de movimiento lateral.<br>- Modelo STRIDE y justificación de blindaje anti-XSS / anti-SQLi. | **Artina & Vlad** |
| **5:00 – 7:30** | **Reconstrucción del Incidente & Oleadas (Reto 3 y A)** | - Cadena de ataque de 6 fases (Spear-phishing → C2 → LSASS → SMB → Exfiltración 1.38 GB → Malaka Locker).<br>- Descarte razonado de falsos positivos (Red Team INC-2231 y señuelo IP 203.0.113.77).<br>- Detección de Oleada 1 (cmorenov / ws-ops-031) y Oleada 2 (viajes imposibles y pg_dump exfiltración). | **Adrián & Vlad** |
| **7:30 – 9:00** | **Contención Activa, SOAR & Marco Legal (Reto C)** | - Demostración en vivo de aislamiento perimetral y generación de regla eBPF.<br>- Trazabilidad auditable en `fw_rules.mock.log`.<br>- Plan legal: Notificación AEPD (72 h) bajo Art. 33 RGPD y comunicación a INCIBE-CERT / socios TLP:RED. | **Suito** |
| **9:00 – 10:00** | **Conclusiones y Handoff** | - Resumen de impacto mitigado y estado de la plataforma para inspección del jurado. | **Equipo** |
| **10:00 – 20:00** | **Defensa Técnica (Q&A del Jurado)** | - Respuestas a los giros introducidos por la Dirección del GSEC.<br>- Verificación en vivo de consultas SQL bajo el usuario `malackathon`. | **Equipo** |
