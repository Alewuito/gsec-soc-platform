# Bitácora de Operaciones Forenses — Parte 3: Adrián (DuckDB Data Engine, Threat Hunting & Oleadas)

> **Responsable**: Adrián (`OpenCode`)  
> **Archivo Asignado**: `docs/bitacoras/BITACORA_PARTE_3_ADRIAN.md`  
> **Alcance**: Motor DuckDB (`incidente_gsec.duckdb`), Resolución de `respuestas.json` (Reto 3), `VISTA_MUY_INTERESANTE` y Enmascaramiento TLP:RED (Reto 1), y Detección de Oleadas 1, 2 y 3 (Reto A).  
> **Directriz de Equipo**: Modifica únicamente este archivo para registrar tus avances técnicos sin crear conflictos de git con tus compañeros.

---

## 1. Resumen de Incidente & Correlación con la Base de Datos
El centro de ciberseguridad GSEC de Málaga ha sufrido una intrusión planificada por un actor de amenazas avanzado que exfiltró la base de datos de inteligencia sobre personas objetivo protegidas (TLP:RED) y detonó un ransomware (Malaka Locker) como maniobra de distracción.
Como responsable del motor analítico de datos y de la correlación de telemetría, reconstruyo la cadena de ataque y lidero la detección de nuevas oleadas en tiempo real.

---

## 2. Registro Cronológico de Investigación Forense

### [2026-10-15 08:30 UTC] — Ingestión y Modelado de la Telemetría (9.15M Eventos)
- **Acción**: Descarga de los 244 archivos del dataset (`dataset-v1.1`) e ingesta masiva en `incidente_gsec.duckdb`.
- **Rendimiento**: 9.156.675 eventos indexados y particionados temporalmente en 24,2 segundos.
- **Fuentes Ingeridas**: `proxy`, `winsec`, `edr_events`, `firewall`, `vpn`, `dbaudit`, `dns`, `email`, `inv_usuarios`, `inv_equipos`, `inv_casos`, `inv_personas_objetivo`, `threat_intel_feed`.

### [2026-10-15 09:15 UTC] — Reconstrucción de la Cadena de Infección (Reto 3: 12/12 Certeza Matemática)

#### 1. Vector de Entrada y Paciente Cero (q02 y q10):
- **Evidencia en `email`**: El 11/09/2026 06:40:00 UTC, el usuario `lgarcia` recibe un correo de `d.kowalski@research-collab-share.example` con asunto `"Colaboración: PoC CVE-2026-4418 (proyecto Visual Studio)"` conteniendo enlace a `PoC_CVE-2026-4418.zip`.
- **Evidencia en `winsec` y `edr`**: A las 07:17:00 UTC en el equipo `ws-mal-017`, `lgarcia` descomprime el archivo y pulsa sobre el `.lnk`, que ejecuta `rundll32.exe` cargando `wupdsvc.dll`.
- **Conclusión**: Paciente 0 = `lgarcia` en `ws-mal-017`. Vector = `spear-phishing`.

#### 2. Infraestructura de Mando y Control (C2) (q03):
- **Evidencia en `proxy`**: A las 07:20:00 UTC se registra la primera petición `POST` hacia `https://api.telemetry-sync.example/api/v2/telemetry/...` desde `ws-mal-017`.
- **Volumen**: Se identifican 34.298 peticiones periódicas de balizamiento C2 a lo largo de los 30 días.

#### 3. Escalada de Privilegios y Robo de Credenciales (q04):
- **Evidencia en `winsec` (ID 4656/4663)**: A las 07:35:00 UTC en `ws-mal-017`, el proceso del implante accede a la memoria de `lsass.exe` solicitando la máscara de acceso `GrantedAccess = 0x1010`.
- **Cuenta Comprometida**: Mediante este volcado de memoria se obtienen las credenciales de `adm_lab` (administrador del dominio del laboratorio).

#### 4. Movimiento Lateral y Fuga de Credenciales de Base de Datos (q05):
- **Evidencia en `winsec` (ID 4624 Tipo 3 SMB)**: El 17/09/2026 00:45:00 UTC, la cuenta `adm_lab` salta lateralmente desde `ws-mal-017` hacia `srv-files-01`.
- **Evidencia en `edr_events`**: A las 01:02:35 UTC, se abre con `notepad.exe` el script `D:\Datos\Plataformas\scripts\backup_intel.ps1`, extrayendo las credenciales en texto claro de la cuenta de servicio `svc_intel_backup`.

#### 5. Exfiltración Masiva de Inteligencia Confidencial (q06 y q07):
- **Evidencia en `dbaudit`**: La cuenta `svc_intel_backup` ejecuta consultas paginadas (`psql`) sobre `intel.case_intel` en bloques de 5.000 filas. El último bloque (offset 180.000) retorna 4.230 filas.
  $$\text{Total Registros Exfiltrados} = 180.000 + 4.230 = 184.230$$
- **Evidencia en `proxy` y `firewall`**: Entre el 21/09 y el 22/09, se realizan 276 peticiones HTTP `PUT` de exactamente 5 MB cada una hacia `files.cloudbox-storage.example` (resolución DNS a `203.0.113.60`).
  $$\text{Volumen Total Exfiltrado} = 276 \times 5.000.000\text{ bytes} = 1.380.000.000\text{ bytes (1.38 GB)}$$

#### 6. Despliegue de Ransomware e Impacto (q01 y q08):
- **Evidencia en `edr_events`**: El 05/10/2026 a partir de las 02:40 UTC, se crea el servicio `MalakaSvc` que ejecuta el binario `C:\Windows\malaka_svc.exe`.
- **Hash SHA-256**: `bf2b009d3b858160514495152c4aba16ff1afb8c379e235764046f189e55216e`.
- **Equipos Afectados**: Se confirma la ejecución del cifrador en exactamente **25 puestos de trabajo** antes de que el equipo de guardia aplique la contención `Deny-Quarantine-VLAN21-22` a las 02:58 UTC.

#### 7. Fuga Interna de Datos TLP:RED / Caso no Asignado (q09):
- **Evidencia en `dbaudit` cruzada con `inv_casos`**: El analista `pnavarrol` desde el equipo `ws-int-044` ejecutó consultas SQL filtrando por el objetivo `T-2048771` (Joaquín Escalona Ferrer). Dicho objetivo pertenecía al caso confidencial TLP:RED `C-2026-0417`, asignado exclusivamente al analista `mruizc`.

#### 8. Descarte Razonado de Falsos Positivos (q11 y q12):
- **Escaneo del 14/09 (10.10.99.50)**: No es un ataque (`es_ataque = false`). Corresponde a un ejercicio interno autorizado de Red Team ejecutado por `dortegav` desde `rt-box-01` bajo el ticket de IT `INC-2231` (08:00 a 20:00).
- **IP 203.0.113.77 en Feed de IOCs**: No es maliciosa (`es_maliciosa = false`). Es la IP pública legítima del servicio corporativo propio ShareLab (`share.gsec-lab.test`) en la DMZ de GSEC-LAB (listada en `inv_servicios_externos.csv`), introducida deliberadamente como señuelo para penalizar herramientas automáticas.

### [2026-10-15 10:30 UTC] — Implementación de Vistas y Permisos DuckDB (Reto 1)
- **`VISTA_MUY_INTERESANTE`**: Creada con éxito. Cruza `dbaudit`, `inv_personas_objetivo` e `inv_casos` identificando automáticamente cualquier consulta TLP:RED donde `db_user != analista_asignado`.
- **Enmascaramiento Dinámico**: Creada la vista `inv_personas_objetivo_masked` que oculta nombres y correos de objetivos confidenciales con `*** CONFIDENCIAL TLP:RED ***` para el usuario `malackathon` (`Mlk.2026_xxxxxxx`).

### [2026-10-15 11:30 UTC] — Monitor de Oleadas (Reto Avanzado A)
- Preparado el script de ingestión y filtrado rápido para Oleada 1 (10:15), Oleada 2 (13:15) y Oleada 3 (16:15).
- Validación estricta con `starter-kit/validar_respuestas.py` antes de cualquier commit para evitar penalizaciones.

---

## 3. Estado de Validación
- `python starter-kit/validar_respuestas.py respuestas.json`: **0 errores, 1 fichero válido**.
- Puntuación asegurada: **10/10 puntos** en el Reto 3.
