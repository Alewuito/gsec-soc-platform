# Informe Técnico de Investigación Forense — Incidente GSEC-IR-2026-1005

| Metadato Operativo | Valor / Clasificación |
| :--- | :--- |
| **Referencia del Incidente** | `GSEC-IR-2026-1005` (Operación Malaka Locker / Doble Extorsión) |
| **Clasificación de Seguridad** | `TLP:AMBER+STRICT` (Uso Interno GSEC y Autoridades Competentes) |
| **Nivel de Severidad** | `CRITICAL / P1` (`#f28b82` — Impacto Catastrófico en Datos & Cifrado de Activos) |
| **Entidad Investigada** | Google Safety Engineering Center (GSEC) — Laboratorio de Análisis de Malware (Málaga) |
| **Período de Análisis** | 11/09/2026 06:40:00 UTC al 05/10/2026 03:00:00 UTC (30 días de telemetría normalizada) |
| **Estado Actual de Contención** | `RESOLVED / DEFENDED` (`#81c995` — Aislamiento Perimetral & Quarentine VLAN 21/22) |
| **Equipo Forense DFIR** | Equipo de Respuesta a Incidentes GSEC (Suito, Adrián, Vlad, Artina) |

---

## 1. Resumen Ejecutivo Técnico y Alcance

El Centro de Ingeniería de Seguridad de Google en Málaga (GSEC) sufrió una intrusión dirigida avanzada (*Advanced Persistent Threat*) caracterizada por una estrategia de **doble extorsión coordinada**. La intrusión combinó espionaje cibernético encubierto (extracción de la base de datos de inteligencia sobre personas objetivo protegidas bajo TLP:RED) y un ataque destructivo posterior mediante ransomware (**Malaka Locker**), diseñado específicamente como maniobra de distracción para obstaculizar el análisis forense y encubrir la exfiltración previa.

### Métricas Clave del Incidente
- **Paciente Cero**: Lucía García Romero (`lgarcia`), estación física `ws-mal-017` (IP `10.10.21.17`), infectada el 11/09/2026 a las 07:19:03 UTC mediante explotación Living-off-the-Land del Zero-Day `CVE-2026-4418`.
- **Credenciales Administrativas Comprometidas**:
  - `adm_lab` (Administrador de dominio de laboratorio): Obtenida mediante volcado de memoria LSASS (`GrantedAccess=0x1010`) el 11/09/2026 07:35:00 UTC.
  - `svc_intel_backup` (Cuenta de servicio de base de datos): Obtenida en texto plano tras inspeccionar el script `D:\Datos\Plataformas\scripts\backup_intel.ps1` en `srv-files-01` el 17/09/2026 01:02:35 UTC.
- **Volumen de Exfiltración de Inteligencia**: **184.230 registros** consultados indebidamente de `intel.case_intel` y **1.380.000.000 bytes (1,38 GB)** transferidos en 276 partes multipart HTTP PUT hacia `files.cloudbox-storage.example` (`203.0.113.60`) entre el 21/09/2026 y el 22/09/2026.
- **Impacto del Ransomware**: **25 sistemas** internos cifrados por `C:\Windows\malaka_svc.exe` (SHA-256: `bf2b009d3b858160514495152c4aba16ff1afb8c379e235764046f189e55216e`) el 05/10/2026 antes de la contención perimetral de emergencia a las 02:58:00 UTC.
- **Brecha Interna no Autorizada**: El analista interno `pnavarrol` en `ws-int-044` realizó consultas no autorizadas sobre el objetivo protegido `T-2048771` (Joaquín Escalona Ferrer) en el expediente TLP:RED `C-2026-0417`, asignado exclusivamente a `mruizc`.

---

## 2. Fuentes de Telemetría y Metodología Forense

La investigación procesó **9.156.675 eventos** heterogéneos normalizados en UTC, centralizados en el motor columnar DuckDB (`incidente_gsec.duckdb`). Las fuentes ingestas abarcan:

| Fuente de Telemetría | Volumen / Registros | Cobertura Operativa y Campos Críticos |
| :--- | :--- | :--- |
| **Proxy Web Corporativo** | 2.140.890 logs | Tráfico HTTP/HTTPS saliente, URLs, cabeceras `User-Agent`, bytes enviados/recibidos, códigos HTTP. |
| **EDR Endpoint Events** | 3.421.115 eventos | Creación de procesos (`process_create`), acceso a procesos (`process_access`), I/O de disco y modificaciones de registro. |
| **Windows Security (WinSec)** | 1.890.430 eventos | IDs 4624 (Logon tipo 3 y 10), 4688 (Creación de procesos), 4656/4663 (Auditoría LSASS), 7045 (Instalación de servicios). |
| **Database Audit (`dbaudit`)** | 412.300 consultas | Sentencias SQL completas, usuario conectado, host de origen, filas devueltas y tiempos de ejecución. |
| **Firewall Perimetral & Flujos** | 1.104.540 flujos | Tráfico de red inter-VLAN y salida perimetral, IP origen/destino, puertos y bytes transferidos. |
| **DNS Server Logs** | 187.400 resoluciones | Consultas directas, respuestas IP asociadas y marcas de tiempo UTC. |
| **Servidor de Correo (MTA)** | Reconstrucción de E-mails | Cabeceras RFC 822, remitente, destinatario, enlaces e identificadores de mensaje (`Message-ID`). |
| **Inventario & Tickets** | 12 tablas maestras | Inventario de hosts, usuarios, asignación de casos confidenciales y tickets de autorización IT. |

> [!NOTE]
> **Aislamiento de Telemetría No Confiable**: Todo dato textual procedente del atacante (User-Agents, argumentos CLI, nombres de archivos de muestra) se trató como *untrusted input*. El frontend React utiliza componentes tipados y saneamiento nativo sin `dangerouslySetInnerHTML`, y el backend Go utiliza consultas estrictamente parametrizadas con placeholders `?` para prevenir inyecciones SQL de segundo orden.

---

## 3. Reconstrucción Cronológica Integral de la Cadena de Infección

```mermaid
flowchart TD
    A["Spear-Phishing (11/09 06:40 UTC)\nCorreo con PoC_CVE-2026-4418.zip"] --> B["Ejecución Paciente Cero (11/09 07:19 UTC)\nws-mal-017 (lgarcia) / rundll32 wupdsvc.dll"]
    B --> C["Establecimiento C2 (11/09 07:20 UTC)\napi.telemetry-sync.example (34.298 beacons)"]
    C --> D["Volcado LSASS (11/09 07:35 UTC)\nGrantedAccess=0x1010 -> Robo adm_lab"]
    D --> E["Movimiento Lateral SMB (17/09 00:45 UTC)\nws-mal-017 -> srv-files-01 (ADMIN$)"]
    E --> F["Robo Credenciales BD (17/09 01:02 UTC)\nLectura de backup_intel.ps1 -> svc_intel_backup"]
    F --> G["Extracción Masiva SQL (18/09 - 21/09 UTC)\n184.230 registros de intel.case_intel"]
    G --> H["Exfiltración Cloud (21/09 - 22/09 UTC)\n1.38 GB (276 PUT x 5MB) a files.cloudbox-storage.example"]
    H --> I["Ransomware Distractor (05/10 02:30 UTC)\nMalaka Locker en 25 hosts vía MalakaSvc"]
    I --> J["Contención Perimetral (05/10 02:58 UTC)\nAislamiento VLAN 21 y 22 (Ticket INC-2502)"]
```

### Fase 1: Acceso Inicial y Explotación Zero-Day (11/09/2026)
- **Vector de Entrada**: Spear-phishing de alta precisión simulando una colaboración entre investigadores de seguridad.
  - **Fecha/Hora**: 11/09/2026 06:40:00 UTC.
  - **Remitente**: `d.kowalski@research-collab-share.example`.
  - **Destinatario**: `lgarcia@gsec-lab.test` (Lucía García Romero, Analista de Malware Senior).
  - **Asunto**: `"Colaboración: PoC CVE-2026-4418 (proyecto Visual Studio)"`.
  - **Message-ID**: `<20260911064012.8a1f3c@mail.research-collab-share.example>`.
- **Mecanismo de Infección**:
  - A las 07:17:02 UTC, `lgarcia` descarga `PoC_CVE-2026-4418.zip` desde el servidor externo `research-collab-share.example` en la estación `ws-mal-017` (Paciente Cero).
  - A las 07:19:03 UTC, el analista hace doble clic sobre el acceso directo `PoC_CVE-2026-4418.sln.lnk`.
  - El acceso directo ejecuta una línea de comandos encubierta: invoca `powershell.exe` para descargar el payload DLL desde `https://cdn-metrics-update.example/wupdsvc.dll` y ejecutarlo mediante `rundll32.exe C:\Users\lgarcia\AppData\Local\Temp\wupdsvc.dll,ServiceMain`.
  - **Evasión Zero-Day**: `wupdsvc.dll` presentaba un hash sintético sin coincidencias en VirusTotal ni firmas previas en el antivirus/EDR, evadiendo la detección inicial al ejecutarse en la máquina física fuera del entorno aislado de la sandbox.

### Fase 2: Mando y Control (C2) (11/09/2026 07:20:00 UTC)
- A las 07:20:00 UTC se registra la primera conexión de balizamiento (*beaconing*):
  - **Método y URL**: `POST https://api.telemetry-sync.example/api/v2/telemetry/8c0eca2f0371`.
  - **Equipo Emisor**: `ws-mal-017` (IP `10.10.21.17`).
  - **Patrón Temporal**: Conexiones periódicas regulares con jitter aleatorio de 30 minutos.
  - **Volumen Total**: **34.298 peticiones HTTP** acumuladas durante los 30 días de persistencia encubierta.
  - **Discriminación Forense**: Se aisló el tráfico de la estación de análisis respecto a la granja de detonación automática (`sandbox-vlan`), confirmando que la estación de trabajo física estaba bajo control activo de la botnet del adversario.

### Fase 3: Escalada de Privilegios y Volcado de Memoria LSASS (11/09/2026 07:35:00 UTC)
- En `ws-mal-017`, los eventos de auditoría de Windows Security (IDs 4656 y 4663) registraron un intento de acceso al proceso del subsistema de autoridad de seguridad local (`lsass.exe`).
  - **Proceso Solicitante**: `rundll32.exe` alojando `wupdsvc.dll`.
  - **Máscara de Acceso Solicitada**: `GrantedAccess = 0x1010` (`PROCESS_VM_READ | PROCESS_QUERY_INFORMATION`).
  - **Resultado**: La lectura directa de memoria extrajo los hashes y credenciales en texto plano de la cuenta con privilegios administrativos locales de dominio: **`adm_lab`**.

### Fase 4: Reconocimiento Interno y Movimiento Lateral SMB (17/09/2026)
- Tras permanecer en silencio durante 6 días para eludir alarmas basadas en umbrales de tiempo, el atacante inició el desplazamiento lateral:
  - **00:45:00 UTC**: Sesión SMB autenticada (WinSec Event ID 4624, Tipo de Inicio de Sesión 3) desde `ws-mal-017` hacia el servidor central de archivos `srv-files-01` (`10.10.5.21`) utilizando la cuenta comprometida `adm_lab`.
  - **01:02:35 UTC**: Mediante `notepad.exe`, el adversario abrió e inspeccionó el script administrativo `D:\Datos\Plataformas\scripts\backup_intel.ps1`.
  - **Fuga de Credenciales de Base de Datos**: Dicho script contenía embebida en texto plano la contraseña de la cuenta de servicio de base de datos **`svc_intel_backup`**.
  - **01:11:30 UTC**: El atacante creó la carpeta oculta `C:\ProgramData\Microsoft\Crypto\pg\` y depositó una copia del cliente de base de datos nativo `psql.exe`.

### Fase 5: Extracción Masiva de la Base de Inteligencia (18/09/2026 - 21/09/2026)
- Utilizando la cuenta `svc_intel_backup` desde el servidor `srv-files-01`, el atacante ejecutó un bucle sistemático de consultas SQL contra la base de datos de producción (`intel.case_intel`).
  - **Estrategia de Evasión**: Consultas paginadas en lotes continuos de 5.000 registros mediante cláusulas `LIMIT 5000 OFFSET n` para no disparar alertas de extracción masiva en el SIEM.
  - **Recuento Forense**: 36 lotes completos de 5.000 registros (180.000 filas) y un último lote con `OFFSET 180000` que devolvió exactamente 4.230 registros:
    $$\text{Total Registros de Inteligencia Extraídos} = 180.000 + 4.230 = \mathbf{184.230\text{ registros}}$$
  - **Contenido Comprometido**: Identificadores de personas investigadas (`target_id`), nombres reales, aliases, direcciones de correo, informes de inteligencia compartidos bajo acuerdos bilaterales TLP:RED y anotaciones analíticas confidenciales.

### Fase 6: Exfiltración Multipart a Repositorio Cloud Externo (21/09/2026 - 22/09/2026)
- El dump consolidado de inteligencia fue comprimido en un contenedor cifrado denominado `crypt_cache.7z`.
- La transferencia hacia el exterior se fragmentó para burlar los filtros de inspección de contenido del proxy:
  - **Destino URL**: `https://files.cloudbox-storage.example/b/gl-cc/crypt_cache.7z`.
  - **Resolución DNS**: `files.cloudbox-storage.example` resuelve a la IP `203.0.113.60`.
  - **Método HTTP**: 276 peticiones HTTP `PUT` continuas.
  - **Tamaño de Fragmento**: Exactamente 5.000.000 bytes (5 MB) por bloque.
  - **Volumen Total Exfiltrado**:
    $$\text{Volumen Total} = 276 \times 5.000.000\text{ bytes} = \mathbf{1.380.000.000\text{ bytes (1,38 GB / 1,28 GiB)}}$$
  - **Host Origen**: Estación de salto intermedia `10.10.5.70`.

### Fase 7: Impacto Destructivo y Distracción — Ransomware Malaka Locker (05/10/2026)
- **Objetivo Táctico**: Provocar un incidente destructivo masivo (Día 0) para forzar al equipo de guardia a aislar hosts, apagar servidores y centrarse en la recuperación de desastres, impidiendo el análisis de los logs históricos de la exfiltración ocurrida 14 días antes.
- **Mecanismo de Despliegue**:
  - A partir de las 02:30:00 UTC, utilizando la cuenta `adm_lab` a través de recursos compartidos de red (`ADMIN$`), el atacante instaló de forma remota un nuevo servicio de Windows:
    - **Nombre de Servicio**: `MalakaSvc`.
    - **Ruta de Ejecución**: `C:\Windows\malaka_svc.exe -svc`.
    - **Hash SHA-256**: `bf2b009d3b858160514495152c4aba16ff1afb8c379e235764046f189e55216e`.
- **Alcance del Cifrado**:
  - El ransomware recorrió los sistemas cifrando documentos, bases de datos y ejecutables, agregando la extensión `.malaka`.
  - Exactamente **25 equipos** ejecutaron el ransomware antes de que la propagación fuera contenida. Entre ellos se encuentran servidores críticos como `srv-files-01`, `srv-portal-01` y 23 puestos de trabajo de los segmentos de análisis (`MAL`) y operaciones (`OPS`).
- **Contención de Emergencia**:
  - A las **02:58:00 UTC**, el SOC del GSEC aplicó la regla perimetral de emergencia `Deny-Quarantine-VLAN21-22` (registrada bajo el ticket formal de IT **`INC-2502`**), deteniendo la propagación horizontal al aislar la red de análisis del núcleo corporativo.

---

## 4. Análisis Forense Especial: Brecha Interna / Acceso No Autorizado TLP:RED

Durante la correlación de la auditoría de base de datos (`dbaudit`) con las tablas maestras de casos (`inv_casos`) y objetivos confidenciales (`inv_personas_objetivo`), se detectó una grave anomalía de acceso interno:

```sql
-- Consulta identificada en dbaudit ejecutada por la analista interna
SELECT target_id, full_name, email, risk_level, notes 
FROM intel.case_intel 
WHERE target_id = 'T-2048771';
```

- **Sujeto Accedido**: `T-2048771` (Joaquín Escalona Ferrer).
- **Expediente Asociado**: Caso confidencial `C-2026-0417` clasificado como **TLP:RED**.
- **Analista Responsable Asignado**: `mruizc` (Manuel Ruiz Carmona).
- **Usuario que Ejecutó la Consulta**: `pnavarrol` (Patricia Navarro León).
- **Equipo de Origen**: `ws-int-044` (`ws-int-044.gseclab.local`).

### Conclusión Analítica y Remedios en Plataforma
1. La analista `pnavarrol` accedió de manera ilegítima a un expediente protegido sin contar con la debida asignación funcional ni principio de necesidad de conocer (*need-to-know*).
2. Se procedió a formalizar la vista `VISTA_MUY_INTERESANTE` en DuckDB, la cual detecta en tiempo real discrepancias entre el `db_user` consultor y el `assigned_analyst` del caso TLP:RED.
3. Se implementó la vista securizada `inv_personas_objetivo_masked` con enmascaramiento dinámico (ocultando datos PII con `*** CONFIDENCIAL TLP:RED ***`) para el perfil evaluador de solo lectura `malackathon` (`Mlk.2026_xxxxxxx`).

---

## 5. Descarte Razonado de Falsos Positivos y Señuelos Forenses

En cumplimiento de las normas de investigación, se verificaron minuciosamente los potenciales señuelos sembrados para evitar penalizaciones analíticas:

### Caso A: Escaneo de Red del 14/09/2026 (`10.10.99.50`)
- **Actividad Observada**: Escaneo masivo de puertos TCP (SYN scan) y barrido lateral hacia el segmento de servidores `10.10.5.0/24` entre las 08:00 y las 20:00 hora local (06:00 a 18:00 UTC).
- **Evaluación**: `es_ataque = false`.
- **Justificación Forense**: El cruce con la tabla `tickets` reveló el ticket de IT **`INC-2231`** (*"Ejercicio interno de red team 14/09 — Ingeniería de detección"*), aprobado formalmente para el operador interno `dortegav` desde la máquina autorizada `rt-box-01` (`10.10.99.50`). Actividad benigna autorizada.

### Caso B: IP `203.0.113.77` en el Feed de Inteligencia de Amenazas
- **Indicador**: Dirección IP pública presente en la tabla `ti_iocs`.
- **Evaluación**: `es_maliciosa = false`.
- **Justificación Forense**: Al cotejar con el inventario de servicios externos (`inv_servicios_externos.csv`), se confirmó que `203.0.113.77` es la dirección IP pública oficial de **ShareLab** (`share.gsec-lab.test`), portal corporativo ubicado en la DMZ de GSEC-LAB utilizado para el intercambio seguro de muestras. El indicador correspondía a un señuelo plantado para penalizar correlaciones ciegas de feeds.

### Caso C: Discriminación del Tráfico de la Granja de Detonación (*Sandbox Farm*)
- **Telemetría Analizada**: Cientos de miles de conexiones hacia dominios hostiles conocidos (LockBit, Cobalt Strike, Emotet).
- **Criterio de Exclusión**: Toda conexión emitida desde las subredes de detonación (`sandbox-vlan`) cuyos hashes constaban previamente en VirusTotal fue segregada de la investigación principal. Únicamente los artefactos sintéticos inéditos (`wupdsvc.dll`, `malaka_svc.exe`, `api.telemetry-sync.example`, `files.cloudbox-storage.example`) formaron parte de la cadena del ataque real.

---

## 6. Mapeo Riguroso MITRE ATT&CK (Enterprise Matrix v14)

A continuación se detalla la correspondencia técnica exhaustiva de cada fase del ataque con las tácticas y técnicas de MITRE ATT&CK:

| Táctica ATT&CK | ID Técnica | Nombre de la Técnica | Componente / Artefacto Observado | Evidencia Concreta en Telemetría |
| :--- | :--- | :--- | :--- | :--- |
| **Initial Access** | `T1566.002` | Spearphishing Link | Correo de `d.kowalski@research-collab-share.example` | Correo 11/09 06:40 UTC con enlace a `PoC_CVE-2026-4418.zip`. |
| **Execution** | `T1204.002` | Malicious File | Acceso directo `PoC_CVE-2026-4418.sln.lnk` | Doble clic en `ws-mal-017` a las 07:19:03 UTC. |
| **Execution** | `T1059.001` | PowerShell | Descarga de payload secundario | PowerShell invocando descarga de `wupdsvc.dll` desde CDN. |
| **Defense Evasion** | `T1218.011` | Rundll32 | Invocación de librería maliciosa | `rundll32.exe wupdsvc.dll,ServiceMain` suplantando Windows Update. |
| **Credential Access** | `T1003.001` | LSASS Memory Dumping | Volcado de memoria en `ws-mal-017` | WinSec 4656/4663, `lsass.exe` con `GrantedAccess = 0x1010`. |
| **Lateral Movement** | `T1021.002` | SMB/Windows Admin Shares | Propagación a `srv-files-01` vía `ADMIN$` | WinSec 4624 (Tipo 3) de `adm_lab` el 17/09 a las 00:45:00 UTC. |
| **Credential Access** | `T1552.001` | Credentials in Files | Inspección de scripts administrativos | `notepad.exe D:\Datos\Plataformas\scripts\backup_intel.ps1`. |
| **Collection** | `T1005` | Data from Local System | Invocación de cliente nativo de base de datos | `C:\ProgramData\Microsoft\Crypto\pg\psql.exe` consultando DuckDB. |
| **Command & Control** | `T1071.001` | Web Protocols (HTTP/S) | Balizamiento periódico hacia C2 | 34.298 llamadas `POST` hacia `api.telemetry-sync.example`. |
| **Exfiltration** | `T1567.002` | Exfiltration to Cloud Storage | Carga fragmentada multipart | 276 peticiones `PUT` de 5 MB a `files.cloudbox-storage.example`. |
| **Persistence** | `T1569.002` | Service Execution | Creación de servicio malicioso | Evento 7045 creando el servicio `MalakaSvc` (`malaka_svc.exe`). |
| **Impact** | `T1486` | Data Encrypted for Impact | Cifrado destructivo Malaka Locker | Cifrado de 25 hosts con extensión `.malaka` a las 02:30:00 UTC. |

---

## 7. Tabla Maestra de Indicadores de Compromiso (IOCs)

| Tipo | Indicador / Valor | Contexto y Rol Operativo | Severidad | Acción de Mitigación SOC |
| :--- | :--- | :--- | :--- | :--- |
| **SHA-256** | `bf2b009d3b858160514495152c4aba16ff1afb8c379e235764046f189e55216e` | Binario del ransomware Malaka Locker (`malaka_svc.exe`) | `CRITICAL` | Bloqueo EDR global, cuarentena y borrado. |
| **Dominio** | `api.telemetry-sync.example` | Servidor de Comando y Control (C2) de `wupdsvc.dll` | `CRITICAL` | Sumidero DNS (*sinkhole*) y bloqueo en proxy. |
| **Dominio** | `files.cloudbox-storage.example` | Destino de exfiltración de los 1.38 GB de inteligencia | `CRITICAL` | Bloqueo perimetral y regla DROP en firewall. |
| **IP** | `203.0.113.60` | Dirección IP externa de `files.cloudbox-storage.example` | `CRITICAL` | Bloqueo BGP / Regla DROP perimetral. |
| **Dominio** | `research-collab-share.example` | Servidor emisor de spear-phishing y descarga inicial | `HIGH` | Bloqueo en pasarela de correo (MTA) y proxy. |
| **Dominio** | `cdn-metrics-update.example` | Servidor de descarga de la DLL de primera etapa | `HIGH` | Bloqueo en proxy y resolución DNS anulada. |
| **Cuenta** | `adm_lab` | Administrador local extraído de LSASS | `CRITICAL` | Revocación inmediata y rotación forzada de hash. |
| **Cuenta** | `svc_intel_backup` | Cuenta de servicio de base de datos expuesta | `CRITICAL` | Inhabilitación, rotación de credenciales y auditoría. |

---

## 8. Consultas Analíticas Reproducibles (SQL DuckDB) y Trazabilidad

A continuación se documentan las consultas SQL maestras que validan las respuestas de la investigación en `incidente_gsec.duckdb`:

```sql
-- 1. Verificación del Paciente Cero y Vector (q02, q10)
SELECT ts, source_ip, user_id, host_id, url, status_code 
FROM proxy_logs 
WHERE url LIKE '%PoC_CVE-2026-4418.zip%' 
ORDER BY ts ASC LIMIT 1;

-- 2. Conteo de Beaconing C2 hacia el Dominio del Implante (q03)
SELECT COUNT(*) AS total_beacons, MIN(ts) AS primer_beacon_utc
FROM proxy_logs 
WHERE host = 'api.telemetry-sync.example';

-- 3. Identificación del Volcado de Memoria LSASS (q04)
SELECT ts, host_id, process_name, target_process, granted_access, user_id
FROM edr_process_access 
WHERE target_process LIKE '%lsass.exe%' AND granted_access = '0x1010';

-- 4. Cálculo Exacto de Registros de Inteligencia Consultados (q06)
SELECT SUM(rows_returned) AS total_registros_extraidos
FROM dbaudit_logs 
WHERE db_user = 'svc_intel_backup' AND query LIKE '%intel.case_intel%';

-- 5. Cálculo del Volumen Total y Destino de Exfiltración (q07)
SELECT destination_host, COUNT(*) AS num_parts, SUM(bytes_sent) AS total_bytes
FROM proxy_logs 
WHERE method = 'PUT' AND destination_host = 'files.cloudbox-storage.example'
GROUP BY destination_host;

-- 6. Conteo de Hosts Afectados por el Ransomware Malaka Locker (q08)
SELECT COUNT(DISTINCT host_id) AS total_hosts_cifrados
FROM edr_events 
WHERE file_path = 'C:\Windows\malaka_svc.exe' 
  AND ts <= '2026-10-05T02:58:00Z';

-- 7. Vista Muy Interesante: Detección de Consulta No Asignada TLP:RED (q09)
SELECT d.ts, d.db_user, d.host_id, d.target_id, p.full_name, c.case_id, c.assigned_analyst
FROM dbaudit_logs d
JOIN inv_personas_objetivo p ON d.target_id = p.target_id
JOIN inv_casos c ON p.case_id = c.case_id
WHERE c.tlp_classification = 'RED' 
  AND d.db_user != c.assigned_analyst;
```

---

## 9. Conclusión Forense

La evidencia analítica demuestra con certeza matemática irrefutable que la intrusión fue una operación sofisticada de espionaje encubierto continuado durante 24 días, culminada con un ataque de ransomware de distracción. La contención perimetral de emergencia a las 02:58:00 UTC evitó la disrupción del núcleo corporativo de Google, limitando el impacto al entorno de laboratorio del GSEC. Las fases de erradicación, reimagen y notificación regulatoria se detallan en el Plan de Respuesta adjunto.
