# Contexto Analítico Forense & Guía Técnica de Integración (GSEC SOC)

> **Documento Estratégico de Contexto para el Equipo** (Suito, Vlad, Artina y Adrián)  
> **Escenario**: IV Malackathon — Incidente en el Google Safety Engineering Center (GSEC) de Málaga  
> **Directiva de Integración**: Este documento analiza la vulnerabilidad Zero-Day del escenario, desglosa los principales problemas y trampas forenses del enunciado (`ENUNCIADO.md`), y establece los **tips obligatorios** para conectar la Base de Datos (Adrián), el Backend Go (Vlad) y la Consola React (Artina) sin interferencias ni regresiones.

---

## 1. Análisis Profundo de la Vulnerabilidad Zero-Day y la Cadena de Infección

### A. Anatomía del Ataque Zero-Day (`CVE-2026-4418`)
En el escenario ficticio del GSEC, el ataque inicial explota una vulnerabilidad Zero-Day clasificada internamente como **`CVE-2026-4418`**:
1. **Vector de Entrada (Ingeniería Social Táctica)**:
   - Se envía un correo de *spear-phishing* personalizado el **11/09/2026 a las 06:40:00 UTC** desde `d.kowalski@research-collab-share.example` hacia el analista de malware `lgarcia@gsec-lab.test`.
   - **Asunto**: `"Colaboración: PoC CVE-2026-4418 (proyecto Visual Studio)"`.
   - **Pretexto**: Simula una colaboración legítima entre investigadores de centros de seguridad para compartir una prueba de concepto (PoC).
2. **Mecanismo de Infección (Living-off-the-Land)**:
   - Adjunto/enlace de descarga: `PoC_CVE-2026-4418.zip`.
   - Al descomprimirse en la estación física de análisis `ws-mal-017` (Paciente Cero) el 11/09/2026 a las 07:17:00 UTC, el analista hace doble clic en el acceso directo `PoC_CVE-2026-4418.sln.lnk`.
   - El acceso directo no abre Visual Studio: invoca a `rundll32.exe` para cargar la librería maliciosa `wupdsvc.dll` (disfrazada como el servicio legítimo *Windows Update Service*).
3. **Por qué es un Zero-Day**:
   - En el momento de la ejecución **no existen firmas previas en el antivirus ni reglas en el EDR** para `wupdsvc.dll`.
   - El malware se ejecuta en la estación del analista (fuera de la sandbox de detonación aislada), lo que le permite saltarse el aislamiento de red inicial.

---

## 2. Los 10 Grandes Problemas y Trampas al Analizar el Incidente

El jurado y el creador del reto han diseñado un entorno deliberadamente realista con trampas que penalizan el análisis ingenuo o automatizado. A continuación se desglosan los 10 puntos críticos:

### ⚠️ Problema 1: El Ruido Masivo del *Sandbox Farm* vs El Incidente Real
- **La Trampa**: El GSEC detona miles de muestras de malware reales cada hora en su granja de análisis automatizado (*sandbox farm*). La telemetría de red contiene balizas C2 reales, peticiones DNS hostiles y binarios destructivos correspondientes a la investigación cotidiana del centro.
- **Diferencia Fundamental**:
  - Las muestras del *sandbox* corresponden a **familias reales y conocidas** (LockBit, Cobalt Strike, Emotet, etc.) cuyos hashes existen en **VirusTotal**.
  - El malware del incidente real (`wupdsvc.dll`, `malaka_svc.exe`) **NO existe fuera de este reto**. Sus hashes son sintéticos y únicos.
- **Tip para la BD y Backend**: Toda consulta que busque conexiones C2 debe discriminar si el equipo emisor pertenece al segmento de detonación (`sandbox-vlan`) o a las estaciones de analistas / servidores de producción (`ws-mal-017`, `srv-files-01`).

### ⚠️ Problema 2: Señuelos Deliberados y Canarios en los Feeds (-1 de Penalización)
- **La Trampa**: El cuestionario oficial (`respuestas.json`) tiene una regla punitiva: **+1 por acierto, 0 en blanco, -1 por respuesta trampa**. La organización sembró indicadores falsos en el feed de inteligencia.
- **Caso Real del Enunciado (Pregunta q12)**:
  - En el feed de IOCs figura la IP `203.0.113.77`.
  - Si un analista confía ciegamente en el feed, marcará `"es_maliciosa": true` y recibirá un **-1**.
  - **La Realidad**: Al cruzar con el inventario de servicios externos (`inv_servicios_externos.csv`), se descubre que `203.0.113.77` es la IP pública legítima de **ShareLab** (`share.gsec-lab.test`), un servicio de la propia DMZ del laboratorio. La respuesta correcta es obligatoriamente `"es_maliciosa": false`.

### ⚠️ Problema 3: Ejercicios de Red Team Interno Autorizados (Pregunta q11)
- **La Trampa**: El 14/09/2026 entre las 08:00 y las 20:00 se registra un escaneo agresivo de puertos y reconocimiento lateral desde `10.10.99.50` (`rt-box-01`) hacia el segmento `10.10.5.0/24`.
- **La Realidad**: Parece un segundo actor de amenazas, pero al cotejar con los tickets de IT se localiza el ticket **`INC-2231`**, que autoriza formalmente al operador interno `dortegav` a realizar un ejercicio de Red Team. Respuesta obligatoria: `"es_ataque": false`.

### ⚠️ Problema 4: Telemetría Hostil y Ataques a la Propia Consola (SAST, XSS y SQLi)
- **Advertencia Oficial**: *"El jurado probará la consola con los propios datos del reto: si un user-agent malicioso o el nombre de una muestra ejecuta JavaScript en vuestro visor, o un filtro admite inyección SQL, restará puntos."*
- **Vectores Ocultos en el Dataset**:
  - Encabezados `User-Agent` en logs de proxy con payloads como `<script src=...>` o `<iframe src=//evil.example>`.
  - Argumentos de línea de comandos en `winsec` (ID 4688) con secuencias de escape como `' OR '1'='1`.
- **Regla Inquebrantable**:
  - En React: **0 llamadas a `dangerouslySetInnerHTML`**.
  - En Go: **0 concatenaciones `fmt.Sprintf` en SQL**; uso estricto de parámetros preparados `?`.

### ⚠️ Problema 5: Técnicas *Living-off-the-Land* (LotL) y Evasión
- El atacante no compiló herramientas exóticas:
  - Volcado de credenciales: Invocó lectura directa de memoria sobre `lsass.exe` solicitando la máscara `0x1010` (`PROCESS_VM_READ | PROCESS_QUERY_INFORMATION`) para extraer contraseñas de `adm_lab`.
  - Movimiento lateral: Usó recursos administrativos SMB estándar (`ADMIN$`, `C$`) mediante `adm_lab`.
  - Acceso a base de datos: Abrió `backup_intel.ps1` con `notepad.exe` para leer las credenciales en texto plano de `svc_intel_backup`.
  - Exfiltración de inteligencia: Usó la utilidad de consola nativa `psql` para paginar la tabla `intel.case_intel`.

### ⚠️ Problema 6: La Fuga Interna de Inteligencia TLP:RED (Pregunta q09)
- **El Enunciado**: *"Teme que se haya filtrado la base de datos de inteligencia del centro: informes TLP:RED compartidos por socios e identidades de las personas objetivo..."*
- **El Hallazgo**: El analista `pnavarrol` en el equipo `ws-int-044` ejecutó consultas SQL directas contra el objetivo confidencial `T-2048771` (Joaquín Escalona Ferrer).
- **La Infracción**: Ese sujeto pertenecía al caso TLP:RED `C-2026-0417`, asignado en exclusiva al analista `mruizc`. Esta discrepancia es la que debe revelar la vista `VISTA_MUY_INTERESANTE`.

### ⚠️ Problema 7: El Volumen Masivo (9.15 Millones de Eventos en DuckDB)
- Realizar consultas como `SELECT * FROM edr_events` sin cláusulas `WHERE`, sin particiones temporales o sin `LIMIT` colapsará la memoria RAM del equipo o agotará el timeout de la API Go Fiber.

### ⚠️ Problema 8: Doble Extorsión y Distracción mediante Ransomware
- El atacante no detonó el ransomware Malaka Locker (`malaka_svc.exe`) para ganar dinero inmediatamente, sino como **maniobra de distracción** el 05/10/2026 (día 0) para forzar al equipo de respuesta a apagar servidores y borrar logs mientras la exfiltración masiva de **184.230 registros de inteligencia (1.38 GB)** ya se había completado con éxito 14 días antes (21/09/2026).

### ⚠️ Problema 9: Desfases Horarios (UTC vs Hora Peninsular Local)
- Toda la telemetría en DuckDB está normalizada en **UTC (Z)**. Sin embargo, los turnos de trabajo de los analistas, los tickets de IT y las horas de las oleadas están expresados en **hora peninsular española (CEST / UTC+2)**. Confundir UTC con hora local provocará descartar falsos positivos erróneamente.

### ⚠️ Problema 10: Las Oleadas en Vivo (Reto A)
- A las 10:15, 13:15 y 16:15 se publican las oleadas.
- **Riesgo**: No toda oleada contiene un ataque. Informar que una oleada benigna contiene un incidente restará puntos. Cada oleada debe ser verificada antes de emitir el JSON.

---

## 3. Tips Obligatorios para la Conexión Database <-> Backend <-> Frontend

Para que Vlad, Artina y Adrián conecten sus módulos de forma fluida sin pisarse:

### A. Tips para Adrián (DuckDB Data Engine)
1. **No tocar datos en producción mientras la API consulta**:
   - Mantén `incidente_gsec.duckdb` como archivo base.
   - El backend Go debe abrir la base de datos con el flag `access_mode = 'READ_ONLY'` para evitar bloqueos del fichero WAL.
2. **Exposición de Vistas**:
   - Expón la vista obligatoria `VISTA_MUY_INTERESANTE` y la vista anonimizada `inv_personas_objetivo_masked`.
   - El usuario `malackathon` (contraseña `Mlk.2026_xxxxxxx`) debe tener acceso de solo lectura estricto sobre las vistas seguras.
3. **Proyecciones Limpias**:
   - Evita tipos de datos exóticos o complejos de DuckDB en las columnas devueltas; utiliza tipos estándar (`VARCHAR`, `TIMESTAMP`, `BIGINT`, `BOOLEAN`) para que el driver Go `database/sql` los parsee sin errores.

### B. Tips para Vlad (Backend Go Fiber en Puerto 8080)
1. **Consultas Parametrizadas Siempre**:
   ```go
   // CORRECTO: Parámetros preparados anti-SQLi
   rows, err := db.Query("SELECT event_id, ts, source, user_id, host_id, raw_summary FROM events WHERE user_id = ? AND ts >= ? LIMIT ? OFFSET ?", user, from, limit, offset)

   // PROHIBIDO: Concatenación vulnerable
   // query := fmt.Sprintf("SELECT ... WHERE user_id = '%s'", user)
   ```
2. **Paginación Defensiva**:
   - Fuerza un límite máximo por defecto de 100 eventos en `/api/events` (`limit = min(limit, 100)`).
3. **CORS Habilitado para el Frontend**:
   - Permitir `Origin: http://localhost:5173` y cabeceras `Authorization, Content-Type`.
4. **Fechas en Formato Estándar**:
   - Todas las fechas deben serializarse en formato **ISO-8601 UTC** (`2026-09-11T07:20:00Z`).
5. **Autenticación con 2 Roles**:
   - `/api/auth/login` debe aceptar `analista` (`Analista_GSEC.2026`) y `responsable` (`Lead_GSEC.2026`), devolviendo un token y objeto `user`.

### C. Tips para Artina (Frontend React + Vite + Zustand)
1. **Adherencia a los Contratos Inmutables**:
   - Conectar los fetches a `http://localhost:8080` obedeciendo las rutas y campos de `PLAN_MAESTRO.md`.
2. **Cero Renderizado Inseguro (Anti-XSS)**:
   - Renderiza siempre las cadenas de comandos y nombres de ficheros dentro de componentes React estándar: `<span>{item.raw_summary}</span>`. Nunca utilices `dangerouslySetInnerHTML`.
3. **Paleta de Ciberseguridad Oficial**:
   - Sigue los colores de `docs/paleta_ciberseguridad_soc.md`: fondos mate `#131314` / `#1e1f20`, bordes `#3c4043`, rojo amenaza `#f28b82`, verde contenido `#81c995`.
4. **Manejo de Errores y Desconexión**:
   - Si la API no está levantada, muestra un banner discreto de advertencia (`[API_OFFLINE] Fallback a telemetría local`) en lugar de provocar un pantallazo blanco.

---

## 4. Matriz Resumen de los 12 Hallazgos Forenses Oficiales (`respuestas.json`)

Para que todo el equipo conozca la verdad técnica inmutable del incidente:

| ID | Hallazgo | Valor Exacto | Justificación Técnica Inmutable |
| :--- | :--- | :--- | :--- |
| **q01** | Hash Ransomware | `bf2b009d3b858160514495152c4aba16ff1afb8c379e235764046f189e55216e` | Binario `C:\Windows\malaka_svc.exe` (Servicio `MalakaSvc`). |
| **q02** | Paciente Cero | `lgarcia` en `ws-mal-017` | Descarga de `PoC_CVE-2026-4418.zip` el 11/09/2026 07:17 UTC y ejecución del .lnk. |
| **q03** | C2 & Primer Beacon | `api.telemetry-sync.example` a las `2026-09-11T07:20:00Z` | Primer registro en proxy `POST /api/v2/telemetry/...` (34.298 peticiones periódicas). |
| **q04** | Cuenta Admin & Robo | `adm_lab` vía volcado de memoria de LSASS | Acceso `GrantedAccess=0x1010` sobre `lsass.exe` desde `wupdsvc.dll` a las 07:35 UTC. |
| **q05** | Cuenta BD & Script | `svc_intel_backup` en `D:\Datos\Plataformas\scripts\backup_intel.ps1` | Abierto con notepad en `srv-files-01` por `lgarcia` (`adm_lab`) el 17/09 01:02:35 UTC. |
| **q06** | Filas Exfiltradas | `184230` registros | Consultas paginadas a `intel.case_intel` (último lote con offset 180000 devolvió 4.230 filas). |
| **q07** | Volumen & Destino | `1380000000` bytes a `files.cloudbox-storage.example` | 276 peticiones PUT de 5 MB cada una (1.38 GB) hacia `files.cloudbox-storage.example` (203.0.113.60). |
| **q08** | Puestos Afectados | `25` equipos | Conteo exacto de puestos donde ejecutó `malaka_svc.exe` antes de la contención a las 02:58 UTC. |
| **q09** | Acceso TLP:RED Ilegítimo | `pnavarrol` en `ws-int-044` | Consultó al objetivo `T-2048771` (Joaquín Escalona Ferrer) en caso `C-2026-0417` asignado a `mruizc`. |
| **q10** | Vector de Entrada | `spear-phishing` | Correo el 11/09 06:40 UTC de `d.kowalski@research-collab-share.example` con PoC CVE-2026-4418. |
| **q11** | Escaneo 14/09 (10.10.99.50) | `es_ataque = false` | Ejercicio de Red Team interno autorizado (ticket `INC-2231`, operador `dortegav` desde `rt-box-01`). |
| **q12** | IP 203.0.113.77 en Feed | `es_maliciosa = false` | IP pública legítima de ShareLab (`share.gsec-lab.test`) en DMZ (`inv_servicios_externos.csv`), señuelo. |
