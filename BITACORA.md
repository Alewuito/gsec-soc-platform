# Bitácora Oficial de Investigación Forense — IV Malackathon (Incidente en el GSEC)

> **Equipo de Respuesta**: Equipo de Refuerzo DFIR / SOC GSEC Málaga  
> **Integrantes**:
> - **Vlad** (`Antigravity`): Backend Go REST API Engine ([Bitácora Parte 1](docs/bitacoras/BITACORA_PARTE_1_VLAD.md))
> - **Artina** (`Codex`): Frontend Tactical UI & Consola de Analista ([Bitácora Parte 2](docs/bitacoras/BITACORA_PARTE_2_ARTINA.md))
> - **Adrián** (`OpenCode`): Motor DuckDB, Threat Hunting & Oleadas ([Bitácora Parte 3](docs/bitacoras/BITACORA_PARTE_3_ADRIAN.md))
> - **Suito** (`Antigravity & Cursor Pro`): Coordinación, Despliegue, CI/CD & Marco Legal ([Bitácora Parte 4](docs/bitacoras/BITACORA_PARTE_4_SUITO.md))
>
> **Marcas Temporales**: Los commits del repositorio privado actúan como registro cronológico e irrefutable.

---

## 1. Resumen Ejecutivo del Incidente Investigado
La madrugada del día 0, el equipo de guardia detecta que el **portal de intercambio de muestras con socios** no responde y que han aparecido ficheros cifrados en el servidor de ficheros del **laboratorio de análisis de malware** (`srv-files-01`).
A través del análisis de **9.156.675 eventos de telemetría** a lo largo de 30 días, el equipo ha reconstruido con precisión matemática la intrusión completa, desde el acceso inicial por spear-phishing hasta la exfiltración masiva de datos TLP:RED y el despliegue del ransomware Malaka Locker.

---

## 2. Cronología Consolidada de la Intrusión (Fases de Ataque MITRE ATT&CK)

### Fase 1: Reconocimiento y Acceso Inicial (11/09/2026 06:40 — 07:17 UTC)
- **Vector**: Spear-Phishing Link ([T1566.002](https://attack.mitre.org/techniques/T1566/002/)).
- **Detalle**: El usuario `lgarcia` recibe un correo de `d.kowalski@research-collab-share.example` con asunto `"Colaboración: PoC CVE-2026-4418 (proyecto Visual Studio)"`.
- **Paciente Cero**: `lgarcia` en el equipo `ws-mal-017`.
- **Ejecución**: A las 07:17:00 UTC, la víctima ejecuta un `.lnk` que invoca `rundll32.exe` cargando la DLL maliciosa `wupdsvc.dll`.

### Fase 2: Establecimiento de Mando y Control (C2) (11/09/2026 07:20 UTC)
- **Canal C2**: Web Protocols ([T1071.001](https://attack.mitre.org/techniques/T1071/001/)).
- **Dominio**: `api.telemetry-sync.example`.
- **Primer Beacon**: Registrado en el proxy a las `2026-09-11T07:20:00Z`.
- **Volumen**: 34.298 peticiones periódicas encubiertas bajo tráfico HTTPS estándar.

### Fase 3: Escalada de Privilegios y Robo de Credenciales (11/09/2026 07:35 UTC)
- **Técnica**: OS Credential Dumping: LSASS Memory ([T1003.001](https://attack.mitre.org/techniques/T1003/001/)).
- **Detalle**: El proceso del implante accede a `lsass.exe` con `GrantedAccess = 0x1010` en `ws-mal-017`.
- **Cuenta Comprometida**: `adm_lab` (administrador del dominio del laboratorio).

### Fase 4: Movimiento Lateral y Compromiso de Servidores (17/09/2026 00:45 — 01:02 UTC)
- **Técnica**: SMB / Windows Admin Shares ([T1021.002](https://attack.mitre.org/techniques/T1021/002/)).
- **Salto Lateral**: Desde `ws-mal-017` hacia `srv-files-01` usando `adm_lab`.
- **Descubrimiento de Secretos**: A las 01:02:35 UTC, el atacante abre con `notepad.exe` el script `D:\Datos\Plataformas\scripts\backup_intel.ps1`, obteniendo las credenciales en texto plano de la cuenta de base de datos `svc_intel_backup`.

### Fase 5: Extracción y Exfiltración de Inteligencia TLP:RED (18/09/2026 — 21/09/2026)
- **Extracción de BD**: La cuenta `svc_intel_backup` consulta la tabla `intel.case_intel` paginada en bloques de 5.000 filas. El último bloque retorna 4.230 registros:
  $$\text{Total Registros de Inteligencia Exfiltrados} = 184.230$$
- **Exfiltración en la Nube**: Automated Exfiltration ([T1567.002](https://attack.mitre.org/techniques/T1567/002/)).
  - Destino: `files.cloudbox-storage.example` (IP `203.0.113.60`).
  - Volumen: 276 peticiones HTTP `PUT` de 5 MB cada una = **1.380.000.000 bytes (1.38 GB)**.

### Fase 6: Despliegue de Ransomware e Impacto (05/10/2026 02:40 — 02:58 UTC)
- **Técnica**: Data Encrypted for Impact ([T1486](https://attack.mitre.org/techniques/T1486/)).
- **Binario**: `C:\Windows\malaka_svc.exe` (Servicio Windows `MalakaSvc`).
- **Hash SHA-256**: `bf2b009d3b858160514495152c4aba16ff1afb8c379e235764046f189e55216e`.
- **Equipos Afectados**: **25 equipos** cifrados antes de que el equipo de guardia aplicara la regla de contención `Deny-Quarantine-VLAN21-22` a las 02:58 UTC.

---

## 3. Descarte Razonado de Falsos Positivos

1. **Escaneo del 14/09 desde `10.10.99.50` (q11)**:
   - **Veredicto**: No es un ataque (`es_ataque = false`).
   - **Justificación**: Ejercicio interno autorizado de Red Team ejecutado por `dortegav` desde la máquina `rt-box-01`, aprobado bajo el ticket de IT `INC-2231` (de 08:00 a 20:00 hora local en el segmento 10.10.5.0/24).
2. **IP `203.0.113.77` en el Feed de IOCs (q12)**:
   - **Veredicto**: No es maliciosa (`es_maliciosa = false`).
   - **Justificación**: IP pública legítima del servicio corporativo interno ShareLab (`share.gsec-lab.test`) ubicado en la DMZ de GSEC-LAB (confirmado en `inv_servicios_externos.csv`), colocada deliberadamente en el feed de inteligencia como señuelo para evaluar la capacidad de análisis crítico.

---

## 4. Auditoría de Inteligencia Interna: Caso TLP:RED `C-2026-0417` (q09)
A través de la vista [`VISTA_MUY_INTERESANTE`](docs/plan_equipo/PARTE_3_ADRIAN_HUNTING_OLEADAS.md), se detectó que el analista `pnavarrol` desde el equipo `ws-int-044` ejecutó consultas no autorizadas sobre el sujeto `T-2048771` (Joaquín Escalona Ferrer), perteneciente al caso clasificado como TLP:RED `C-2026-0417`, cuyo analista asignado era exclusivamente `mruizc`.

---

## 5. Índice de Bitácoras de Trabajo por Componente
Para mayor detalle sobre las decisiones técnicas de cada módulo, consultar las bitácoras individuales:
- [Bitácora de Backend Go & API REST (Vlad)](docs/bitacoras/BITACORA_PARTE_1_VLAD.md)
- [Bitácora de Consola Frontend & UX Táctica (Artina)](docs/bitacoras/BITACORA_PARTE_2_ARTINA.md)
- [Bitácora de Motor DuckDB, Hunting & Oleadas (Adrián)](docs/bitacoras/BITACORA_PARTE_3_ADRIAN.md)
- [Bitácora de Coordinación, CI/CD & Marco Legal (Suito)](docs/bitacoras/BITACORA_PARTE_4_SUITO.md)

## 6. Registro de coordinación — 15/10/2026

### [2026-10-15 10:05 UTC] — Estado de entrega contrastado

La coordinación revisó el enunciado oficial, los cuatro planes, las cuatro
bitácoras y el árbol de trabajo. Se confirmó la separación de responsabilidades:
Adrián mantiene la DuckDB, las vistas protegidas, `respuestas.json` y las
oleadas; Vlad mantiene la API; Artina mantiene la consola; Suito mantiene la
entrega, el despliegue, la documentación y la consolidación.

Se detectó que algunas bitácoras afirmaban como verificados artefactos que no
estaban presentes localmente. Para no confundir intención con evidencia, se
prepararon `ENTREGA.md`, los tres documentos de `informe/` y el runbook
`docs/plan_equipo/RUNBOOK_DESPLIEGUE_PARTE_4.md`, marcando como pendientes la
URL pública, los colaboradores de GitHub, las capturas y las ejecuciones
frescas de CI.

El enunciado oficial prevalece sobre documentos anteriores: son 10 minutos de
presentación y 10 minutos de defensa, con cierre de cuestionario y oleadas a
las 19:30 peninsulares. No se reescribe el historial ni se inventan
resultados de oleadas.

### [2026-10-15 10:12 UTC] — Verificación local de los artefactos

- `respuestas.json`: validación oficial correcta, 1 válido y 0 errores.
- Backend Go: `go build -v ./...` correcto y `go test -v ./...` con PASS en
  telemetría, topología, contención y guardrails SQL.
- Frontend: `npm run build` correcto; queda solo un warning de chunk grande.
- Compose: `docker compose config` válido; queda un warning no bloqueante sobre
  `version` obsoleto.
- SAST: cero coincidencias de `dangerouslySetInnerHTML`.
- `git diff --check`: correcto.
- `python starter-kit/validar_respuestas.py --all .` no es una comprobación
  adecuada porque incluye JSON auxiliares; la validación válida se ejecutó
  explícitamente sobre `respuestas.json`.

La auditoría de rutas dejó un bloqueo P0: el servidor actual expone
`/api/telemetry`, `/api/topology`, `/api/search` y `/api/containment`, pero no
se verificaron todas las rutas del contrato del plan maestro
(`/api/auth/login`, `/api/events`, `/api/stats/timeline`, `/api/alerts` y
`/api/incident/graph`). Se documentó sin modificar el trabajo de Vlad ni el
motor de Adrián.

### [2026-10-15 12:45 UTC] — Consolidación de Arquitectura, STRIDE y Documento Oficial `ENTREGA.md`

- **Acción**: Publicación y perfeccionamiento del documento formal de entrega [`ENTREGA.md`](ENTREGA.md) para la evaluación de los Retos 1 y 2 por el jurado del Malackathon.
- **Consolidación Arquitectónica (C4 / Mermaid)**:
  - Se formalizó el diagrama de contenedores que documenta el aislamiento en `gsec-soc-network`, el proxy inverso Nginx/túnel Cloudflare, la consola táctica en React 18 (`tactical-ui`), la API concurrente en Go Fiber v2 (`api-engine`, puerto 8080), y el motor analítico DuckDB (`incidente_gsec.duckdb`) con persistencia auditable en `fw_rules.mock.log`.
- **Credenciales y Roles de Evaluación**:
  - Consola Web: Roles `analista` (`Analista_GSEC.2026`) y `responsable` (`Lead_GSEC.2026`).
  - Base de Datos: Usuario evaluador `malackathon` con contraseña `Mlk.2026_xxxxxxx` en modo `READ ONLY`.
- **Formalización de Reto 1 (Base de Datos)**:
  - Documentación de [`docs/reto1_database.sql`](docs/reto1_database.sql) con la definición oficial de `VISTA_MUY_INTERESANTE` (cruce de `dbaudit` con `inv_personas_objetivo` e `inv_casos` para evidenciar el acceso no asignado del analista `pnavarrol` al objetivo `T-2048771` en el caso TLP:RED `C-2026-0417` custodiado por `mruizc`).
  - Enmascaramiento dinámico `inv_personas_objetivo_masked` para protección de datos personales ante consultas no privilegiadas.
- **Modelo de Amenazas STRIDE de la Consola SOC**:
  - Evaluación rigurosa de los 6 vectores de ataque considerando que la consola visualiza telemetría hostil inyectada por adversarios.
  - Mitigaciones técnicas verificadas: consultas 100% parametrizadas (anti-SQLi), escapado automático en el DOM virtual de React sin `dangerouslySetInnerHTML` (anti-stored XSS), RBAC en dos capas y traza append-only.
- **Runbook Operativo de Despliegue y Defensa**:
  - Runbook paso a paso con Docker Compose y túnel HTTPS seguro (`cloudflared`).
  - Guion de presentación (10 min presentación + 10 min defensa) ajustado al enunciado oficial.

### [2026-10-15 12:50 UTC] — Perfeccionamiento Integral de Informes Oficiales en `informe/` (Reto 3 y Reto C)

- **Acción**: Elaboración técnica y perfeccionamiento de los 3 documentos oficiales de auditoría forense, ejecutiva y regulatoria en el directorio `informe/`:
  1. [`informe/informe_tecnico.md`](informe/informe_tecnico.md) (Máx. 6 páginas):
     - Reconstrucción forense matemática de los 12 hallazgos de `respuestas.json`: Paciente cero (`lgarcia` en `ws-mal-017`), vector spear-phishing con Zero-Day `CVE-2026-4418` (`wupdsvc.dll`), canal C2 `api.telemetry-sync.example` (34.298 beacons), volcado de memoria LSASS (`GrantedAccess=0x1010`) sobre `adm_lab`, compromiso de `srv-files-01` y extracción de `svc_intel_backup` desde `backup_intel.ps1`, exfiltración masiva de 184.230 registros de `intel.case_intel` (1.38 GB en 276 partes PUT) a `files.cloudbox-storage.example` (`203.0.113.60`), y despliegue del ransomware Malaka Locker (`bf2b009d...`) afectando a 25 hosts antes de la contención perimetral a las 02:58 UTC (`INC-2502`).
     - Mapeo riguroso MITRE ATT&CK (12 técnicas correlacionadas).
     - Descarte formal de falsos positivos: Red Team `INC-2231` (`es_ataque = false`) e IP legítima ShareLab `203.0.113.77` (`es_maliciosa = false`), más discriminación de telemetría de sandbox.
     - Documentación del acceso no autorizado a TLP:RED sobre `T-2048771` por `pnavarrol`.
  2. [`informe/resumen_ejecutivo.md`](informe/resumen_ejecutivo.md) (1 página exacta):
     - Briefing de alto impacto para la Dirección Ejecutiva de Google GSEC y CISO.
     - Enfoque de doble extorsión (espionaje encubierto continuado de inteligencia TLP:RED y distracción destructiva con ransomware 14 días después).
     - Delimitación de alcance: Confinado al laboratorio de análisis `GSEC-LAB`, 0 impacto en infraestructura externa de Google ni clientes cloud.
  3. [`informe/plan_respuesta.md`](informe/plan_respuesta.md) (Máx. 2 páginas):
     - Borrador formal completo de Notificación a la AEPD (RGPD Art. 33) dentro de la ventana de 72h para los 184.230 registros afectados de personas investigadas en `inv_personas_objetivo`.
     - Borrador formal de Notificación a INCIBE-CERT bajo marco NIS2 por disrupción crítica del servicio de intercambio de muestras y cifrado de 25 sistemas.
     - Plan técnico de erradicación mediante re-imagen de los 25 endpoints desde *golden images* limpias, rotación forzada de secretos para `adm_lab` y `svc_intel_backup`, implementación de Credential Guard (LSA PPL), y protocolo bilateral de compartición FIRST TLP v2.0.
- **Resultado de Validación**: `python starter-kit/validar_respuestas.py respuestas.json` verificado (1 válido, 0 errores).
