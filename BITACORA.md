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
