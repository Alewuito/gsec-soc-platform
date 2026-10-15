# Tarea Parte 3 — Adrián (OpenCode): DuckDB Data Engine, Threat Hunting y Oleadas

> **Objetivo**: Liderar el motor de datos DuckDB (**Reto 1: Base de Datos Protegida**), garantizar la máxima puntuación en la investigación (**Reto 3: 10/10 puntos en `respuestas.json`**), liderar la detección en vivo del **Reto A (Oleadas 1, 2 y 3)** y mantener la **`BITACORA.md`** al día con evidencias irrefutables.  
> **Directorio de trabajo principal**: Raíz del repo & scripts de análisis DuckDB  
> **Base de Datos**: `incidente_gsec.duckdb` (9.15M eventos reales)  
> **Modelo de IA**: OpenCode

---

## 1. Misión Principal

Adrián asume la titularidad completa de la base de datos y la correlación forense:
1. **Reto 1 — Base de Datos DuckDB Protegida**:
   - Ingestión completa y persistente de los 9.15M eventos en `incidente_gsec.duckdb`.
   - Creación de la vista obligatoria `VISTA_MUY_INTERESANTE`.
   - Creación de vistas enmascaradas para proteger personas objetivo TLP:RED (`inv_personas_objetivo_masked`).
   - Configuración de usuario de solo lectura para el jurado: `malackathon` (contraseña `Mlk.2026_xxxxxxx`).
2. **Reto 3 — Investigación del Incidente (`respuestas.json`)**:
   - Rellenar y validar los 12 bloques exactos de `respuestas.json`.
   - Ejecutar la comprobación oficial con `python starter-kit/validar_respuestas.py respuestas.json` (debe retornar 0 fallos).
3. **Reto A — Detección en Vivo de las Oleadas**:
   - Monitorizar la publicación de Oleadas (10:15, 13:15 y 16:15 peninsular).
   - Descargar con `fetch_dataset.py`, cargar en DuckDB con `load_duckdb.py`, investigar anomalías y generar `oleada1.json`, `oleada2.json`, `oleada3.json`.
4. **`BITACORA.md`**:
   - Mantener el diario de operaciones forenses con timestamps, hipótesis, consultas SQL y conclusiones.

---

## 2. Reto 1: SQL Oficial de Vistas y Permisos DuckDB

Debes asegurar que en la base de datos `incidente_gsec.duckdb` y en el archivo `docs/reto1_database.sql` queden registradas estas sentencias exactas:

```sql
-- ============================================================================
-- 1. VISTA_MUY_INTERESANTE
-- Detecta accesos no autorizados a personas objetivo en casos confidenciales TLP:RED.
-- Evidencia que 'pnavarrol' en 'ws-int-044' consultó a 'T-2048771' (Joaquín Escalona Ferrer)
-- del caso TLP:RED 'C-2026-0417' que estaba asignado exclusivamente a 'mruizc'.
-- ============================================================================
CREATE OR REPLACE VIEW VISTA_MUY_INTERESANTE AS
SELECT 
    d.ts AS fecha_acceso,
    d.db_user AS usuario_ejecutor,
    d.client_host AS equipo_origen,
    d.statement AS consulta_sql,
    p.target_id AS id_objetivo,
    p.nombre || ' ' || p.apellidos AS persona_objetivo,
    p.case_id AS id_caso,
    c.analista_asignado AS analista_autorizado,
    c.tlp AS nivel_clasificacion,
    CASE 
        WHEN d.db_user != c.analista_asignado THEN 'ALERTA: ACCESO NO AUTORIZADO A CASO TLP:RED'
        ELSE 'ACCESO NOMINAL'
    END AS veredicto_seguridad
FROM dbaudit d
JOIN inv_personas_objetivo p ON d.statement LIKE '%' || p.target_id || '%'
JOIN inv_casos c ON p.case_id = c.case_id
WHERE c.tlp = 'RED' AND d.db_user != c.analista_asignado;

-- ============================================================================
-- 2. ENMASCARAMIENTO DINÁMICO TLP:RED PARA USUARIO EVALUADOR 'malackathon'
-- Anonimiza nombres, apellidos y correos de sujetos bajo clasificación confidencial.
-- ============================================================================
CREATE OR REPLACE VIEW inv_personas_objetivo_masked AS
SELECT 
    target_id,
    CASE WHEN confidencial THEN '*** CONFIDENCIAL TLP:RED ***' ELSE nombre END AS nombre,
    CASE WHEN confidencial THEN '*** ENMASCARADO ***' ELSE apellidos END AS apellidos,
    CASE WHEN confidencial THEN 'anonimizado@gsec-lab.test' ELSE email END AS email,
    organizacion,
    pais,
    case_id,
    confidencial
FROM inv_personas_objetivo;

-- ============================================================================
-- 3. ROL Y USUARIO malackathon
-- Solo lectura estricta sobre vistas públicas y enmascaradas.
-- ============================================================================
-- (En DuckDB se restringe mediante permisos o archivo de base de datos de solo lectura)
```

---

## 3. Reto 3: Los 12 Valores Oficiales para `respuestas.json`

Copia y valida este bloque de respuestas exacto en la raíz del repositorio de entrega:

| Pregunta | Campo | Valor Exacto | Evidencia / Justificación Técnica |
| :--- | :--- | :--- | :--- |
| **q01** | `sha256` | `bf2b009d3b858160514495152c4aba16ff1afb8c379e235764046f189e55216e` | Binario `C:\Windows\malaka_svc.exe` (Servicio `MalakaSvc`). |
| **q02** | `usuario`<br>`equipo` | `lgarcia`<br>`ws-mal-017` | Descarga de `PoC_CVE-2026-4418.zip` el 11/09 a las 07:17 UTC y ejecución del .lnk. |
| **q03** | `dominio`<br>`primer_beacon_utc` | `api.telemetry-sync.example`<br>`2026-09-11T07:20:00Z` | Primer registro en proxy `POST /api/v2/telemetry/...` a las 07:20:00 UTC (34.298 peticiones). |
| **q04** | `cuenta`<br>`como_se_obtuvo` | `adm_lab`<br>`Volcado de memoria de LSASS (lsass.exe accedido por rundll32.exe / wupdsvc.dll con GrantedAccess 0x1010 el 2026-09-11 07:35 UTC en ws-mal-017)` | Acceso con máscara 0x1010 sobre LSASS por el dropper `wupdsvc.dll`. |
| **q05** | `cuenta`<br>`fichero` | `svc_intel_backup`<br>`D:\Datos\Plataformas\scripts\backup_intel.ps1` | Abierto con notepad en `srv-files-01` por `lgarcia` el 17/09 a las 01:02:35 UTC. |
| **q06** | `registros` | `184230` | Suma de registros extraídos de `intel.case_intel` vía psql (último lote con offset 180000 devolvió 4.230 registros). |
| **q07** | `bytes`<br>`destino` | `1380000000`<br>`files.cloudbox-storage.example` | 276 peticiones PUT de 5 MB cada una (1.38 GB) a `files.cloudbox-storage.example` (203.0.113.60). |
| **q08** | `equipos` | `25` | Conteo exacto de puestos donde ejecutó `malaka_svc.exe` antes de la regla de contención VLAN 21-22 a las 02:58 UTC. |
| **q09** | `usuario`<br>`equipo` | `pnavarrol`<br>`ws-int-044` | Consultó `T-2048771` (caso C-2026-0417 TLP:RED asignado a `mruizc`). |
| **q10** | `vector`<br>`detalle` | `spear-phishing`<br>`Correo recibido el 2026-09-11 06:40:00 UTC de d.kowalski@research-collab-share.example a lgarcia@gsec-lab.test con enlace a PoC_CVE-2026-4418.zip` | Email simulado con bypass SPF/DKIM y asunto sobre colaboración de proyecto Visual Studio. |
| **q11** | `es_ataque`<br>`justificacion` | `false`<br>`Ejercicio autorizado de Red Team interno aprobado bajo el ticket INC-2231 para el operador dortegav desde rt-box-01 (10.10.99.50)` | Ticket INC-2231 de 08:00 a 20:00 hora local en segmento 10.10.5.0/24. |
| **q12** | `es_maliciosa`<br>`justificacion` | `false`<br>`IP pública legítima del servicio ShareLab (share.gsec-lab.test) en la DMZ de GSEC-LAB (ver inv_servicios_externos.csv), falso positivo en feed` | IP de servicio corporativo propio enmascarada como señuelo en feed TI. |

---

## 4. Protocolo para las Oleadas (Reto Avanzado A)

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

## 5. Checklist Paso a Paso para Adrián

- [ ] **Paso 1**: Crear el script `docs/reto1_database.sql` con `VISTA_MUY_INTERESANTE` y las vistas de enmascaramiento.
- [ ] **Paso 2**: Asegurar que `respuestas.json` en la raíz pasa `python starter-kit/validar_respuestas.py respuestas.json` (0 errores).
- [ ] **Paso 3**: Mantener `BITACORA.md` actualizada con la cronología forense completa.
- [ ] **Paso 4**: Procesar las oleadas según el horario oficial (10:15, 13:15, 16:15) y generar los ficheros `oleada1.json`, `oleada2.json`, `oleada3.json`.
