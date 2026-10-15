# Tarea Parte 3 — Adrián (OpenCode): Threat Hunting, Respuestas y Oleadas

> **Objetivo**: Garantizar la máxima puntuación en el **Reto 3 (Investigación del Incidente: 10/10 puntos en `respuestas.json`)**, liderar la detección en vivo del **Reto A (Oleadas 1, 2 y 3)** y mantener la **`BITACORA.md`** al día con evidencias formales.  
> **Herramienta principal**: OpenCode & Python 3.10+  
> **Archivos clave**: `respuestas.json`, `oleada1.json`, `oleada2.json`, `oleada3.json`, `BITACORA.md`.

---

## 1. Misión Principal

El Reto 3 tiene corrección 100% automática (+1 punto por acierto, 0 en blanco, -1 por respuesta trampa). La investigación previa en DuckDB ya ha descubierto y demostrado matemáticamente las 12 respuestas con evidencia irrefutable. Tu responsabilidad es:
1. **Rellenar y Validar `respuestas.json`**: Asegurar que pase `python starter-kit/validar_respuestas.py respuestas.json` sin un solo fallo de formato.
2. **Monitor y Automatización de Oleadas (Reto A)**: Preparar un script para procesar las 3 oleadas en cuanto se publiquen, discernir si contienen un ataque real o son falsas alarmas, y generar `oleada1.json`, `oleada2.json` y `oleada3.json`.
3. **Redacción de `BITACORA.md`**: Cronología de la investigación con marcas temporales de commits, hipótesis formuladas, evidencia SQL y conclusiones.

---

## 2. Los 12 Valores Oficiales para `respuestas.json`

Copia y valida este bloque de respuestas exacto en la raíz del repositorio de entrega:

| Pregunta | Campo | Valor Exacto | Evidencia / Justificación Técnica |
| :--- | :--- | :--- | :--- |
| **q01** | `sha256` | `bf2b009d3b858160514495152c4aba16ff1afb8c379e235764046f189e55216e` | Binario `C:\Windows\malaka_svc.exe` (Servicio `MalakaSvc`). |
| **q02** | `usuario`<br>`equipo` | `lgarcia`<br>`ws-mal-017` | Descarga de `PoC_CVE-2026-4418.zip` el 11/09 a las 07:17 UTC y ejecución del .lnk. |
| **q03** | `dominio`<br>`primer_beacon_utc` | `api.telemetry-sync.example`<br>`2026-09-11T07:20:00Z` | Primer registro en proxy `POST /api/v2/telemetry/...` a las 07:20:00 UTC. |
| **q04** | `cuenta`<br>`como_se_obtuvo` | `adm_lab`<br>`Volcado de memoria de LSASS (lsass.exe accedido por rundll32.exe / wupdsvc.dll con GrantedAccess 0x1010 el 2026-09-11 07:35 UTC en ws-mal-017)` | Acceso con máscara 0x1010 sobre LSASS por el dropper `wupdsvc.dll`. |
| **q05** | `cuenta`<br>`fichero` | `svc_intel_backup`<br>`D:\Datos\Plataformas\scripts\backup_intel.ps1` | Abierto con notepad en `srv-files-01` por `lgarcia` el 17/09 a las 01:02:35 UTC. |
| **q06** | `registros` | `184230` | Suma de registros extraídos de `intel.case_intel` vía psql (último lote con offset 180000). |
| **q07** | `bytes`<br>`destino` | `1380000000`<br>`files.cloudbox-storage.example` | 276 peticiones PUT de 5 MB cada una (1.38 GB) a `files.cloudbox-storage.example` (203.0.113.60). |
| **q08** | `equipos` | `25` | Conteo exacto de puestos donde ejecutó `malaka_svc.exe` antes de la contención. |
| **q09** | `usuario`<br>`equipo` | `pnavarrol`<br>`ws-int-044` | Consultó `T-2048771` (caso C-2026-0417 TLP:RED asignado a `mruizc`). |
| **q10** | `vector`<br>`detalle` | `spear-phishing`<br>`Correo recibido el 2026-09-11 06:40:00 UTC de d.kowalski@research-collab-share.example a lgarcia@gsec-lab.test con enlace a PoC_CVE-2026-4418.zip` | Email simulado con bypass SPF/DKIM y asunto sobre proyecto Visual Studio. |
| **q11** | `es_ataque`<br>`justificacion` | `false`<br>`Ejercicio autorizado de Red Team interno aprobado bajo el ticket INC-2231 para el operador dortegav desde rt-box-01 (10.10.99.50)` | Ticket INC-2231 de 08:00 a 20:00 hora local en segmento 10.10.5.0/24. |
| **q12** | `es_maliciosa`<br>`justificacion` | `false`<br>`IP pública legítima del servicio ShareLab (share.gsec-lab.test) en la DMZ de GSEC-LAB (ver inv_servicios_externos.csv), falso positivo en feed` | IP de servicio corporativo propio enmascarada como señuelo en feed TI. |

---

## 3. Protocolo para las Oleadas (Reto Avanzado A)

> ⚠️ **Recomendación de la Organización**: No obsesionarse con las oleadas en detrimento de la consola y la investigación base, pero mantener el ojo en posibles accesos anómalos.

Horarios de publicación (hora peninsular española):
- **Oleada 1**: 10:15
- **Oleada 2**: 13:15
- **Oleada 3**: 16:15

### Flujo de Trabajo ante cada Oleada:
1. **Descarga**:
   ```bash
   python starter-kit/fetch_dataset.py --wave N
   ```
2. **Carga en DuckDB**:
   ```bash
   python starter-kit/load_duckdb.py --public output/public --db incidente_gsec.duckdb --waves output/waves
   ```
3. **Análisis Rápido**:
   - Consultar `waveN.vpn` para logins con fallos MFA o usuarios fuera de turno.
   - Consultar `waveN.winsec` para eventos 4624 tipo 10 (RDP) o 4672.
   - Consultar `waveN.proxy` para tráfico fuera de la VLAN de sandbox.
   - **IMPORTANTE**: Recordar que *no toda oleada es un ataque*. Si es tráfico normal, reportar `"es_ataque": false` con justificación para no ser penalizados (-1).
4. **Validación y Commit**:
   ```bash
   python starter-kit/validar_respuestas.py oleadaN.json
   git add oleadaN.json && git commit -m "feat(detection): reporte de oleada N" && git push
   ```

---

## 4. Checklist Paso a Paso para Adrián

- [ ] **Paso 1**: Generar el archivo `respuestas.json` en la raíz del proyecto con el nombre del equipo y los 12 bloques validados.
- [ ] **Paso 2**: Ejecutar la comprobación obligatoria:
  `python malackathon-upstream/starter-kit/validar_respuestas.py respuestas.json`
  Comprobar que imprime: `1 fichero(s) válido(s), 0 con errores`.
- [ ] **Paso 3**: Crear el archivo `BITACORA.md` documentando la cronología del análisis (fase 1 reconocimiento, fase 2 paciente 0, fase 3 C2 y exfiltración, fase 4 ransomware y contención).
- [ ] **Paso 4**: Estar alerta en los horarios de las oleadas (13:15 y 16:15) para descargar, triar y generar `oleada2.json` y `oleada3.json`.
