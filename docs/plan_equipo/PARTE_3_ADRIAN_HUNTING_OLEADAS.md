# Tarea Parte 3 — Adrián (OpenCode): DuckDB Data Engine, Threat Hunting y Oleadas

> **Objetivo**: Liderar el motor de datos DuckDB (**Reto 1: Base de Datos Protegida**), garantizar la máxima puntuación en la investigación (**Reto 3: 10/10 puntos en `respuestas.json`**), liderar la detección en vivo del **Reto A (Oleadas 1, 2 y 3)** y mantener la **Bitácora Forense Personal** al día con evidencias irrefutables.  
> **Directorio de trabajo principal**: Raíz del repo & scripts de análisis DuckDB  
> **Base de Datos**: `incidente_gsec.duckdb` (9.15M eventos reales)  
> **Modelo de IA**: OpenCode  
> **Bitácora Exclusiva Asignada**: [`docs/bitacoras/BITACORA_PARTE_3_ADRIAN.md`](file:///c:/Users/Alejandro/Desktop/SuitoCarpeta/Malackathon/docs/bitacoras/BITACORA_PARTE_3_ADRIAN.md)

---

## 0. Autonomía y titularidad del track

Adrián mantiene la responsabilidad completa y exclusiva sobre DuckDB, la
ingesta, el modelo, las vistas, los permisos, la investigación forense, las
respuestas y las oleadas. Este track no depende de Vlad, Artina ni Suito.

No debe adaptar tablas o consultas a componentes de la UI durante el
desarrollo. Si los demás tracks necesitan datos, Adrián puede publicar
fixtures o snapshots JSON como handoff, sin exponerles una dependencia de
ejecución sobre su base de datos.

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
4. **Mantenimiento de Bitácora Personal**:
   - Registrar cada hallazgo forense en `docs/bitacoras/BITACORA_PARTE_3_ADRIAN.md` documentando las evidencias matemáticas y SQL del caso según el ENUNCIADO.

---

## 2. Gestión de Bitácora y Casos del ENUNCIADO a Documentar

Cada vez que extraigas evidencias o analices una oleada, añade una entrada en `docs/bitacoras/BITACORA_PARTE_3_ADRIAN.md` con timestamp UTC describiendo:
- **Paciente Cero y Vector**: Spear-phishing de `d.kowalski@research-collab-share.example` a `lgarcia@gsec-lab.test` el 11/09 06:40 UTC descargando `PoC_CVE-2026-4418.zip` y ejecutando `wupdsvc.dll` a las 07:17 UTC en `ws-mal-017`.
- **Canal C2**: Petición inicial a las 07:20:00 UTC a `api.telemetry-sync.example` y conteo de 34.298 beacons en proxy.
- **LSASS Dump**: Acceso con máscara `0x1010` sobre `lsass.exe` a las 07:35:00 UTC para sustraer credenciales de `adm_lab`.
- **Movimiento Lateral y Credenciales de BD**: Acceso a `srv-files-01` por SMB el 17/09 y lectura con notepad de `backup_intel.ps1` conteniendo `svc_intel_backup`.
- **Exfiltración de Inteligencia**: Conteo exacto de 184.230 filas paginadas de `intel.case_intel` y volumen de 1.380.000.000 bytes (1.38 GB en 276 peticiones PUT) a `files.cloudbox-storage.example`.
- **Ransomware Malaka Locker**: Binario `C:\Windows\malaka_svc.exe`, hash `bf2b009d3b858160514495152c4aba16ff1afb8c379e235764046f189e55216e` ejecutado en 25 puestos antes del aislamiento a las 02:58 UTC.
- **Acceso no Asignado TLP:RED**: Detección de consultas del usuario `pnavarrol` en `ws-int-044` sobre `T-2048771` (Joaquín Escalona Ferrer) en caso `C-2026-0417` asignado a `mruizc`.
- **Falsos Positivos Descartados**: Ejercicio autorizado de Red Team (ticket `INC-2231`, 14/09) y falso señuelo de IP 203.0.113.77 (ShareLab en DMZ).
- **Oleadas 1, 2 y 3**: Detección y justificación técnica ante cada entrega en `oleadaN.json`.

---

## 3. Reto 1: SQL Oficial de Vistas y Permisos DuckDB

Debes asegurar que en la base de datos `incidente_gsec.duckdb` y en el archivo `docs/reto1_database.sql` queden registradas estas sentencias exactas:

```sql
-- 1. VISTA_MUY_INTERESANTE: Consultas no autorizadas a inteligencia TLP:RED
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

-- 2. ENMASCARAMIENTO DINÁMICO TLP:RED PARA USUARIO EVALUADOR 'malackathon'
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
```

---

## 4. Checklist Paso a Paso para Adrián

- [ ] **Paso 1**: Registrar el inicio de jornada en `docs/bitacoras/BITACORA_PARTE_3_ADRIAN.md`.
- [ ] **Paso 2**: Crear el script `docs/reto1_database.sql` con `VISTA_MUY_INTERESANTE` y las vistas de enmascaramiento.
- [ ] **Paso 3**: Asegurar que `respuestas.json` en la raíz pasa `python starter-kit/validar_respuestas.py respuestas.json` (0 errores).
- [ ] **Paso 4**: Mantener `BITACORA_PARTE_3_ADRIAN.md` actualizada con la cronología forense completa.
- [ ] **Paso 5**: Procesar las oleadas según el horario oficial (10:15, 13:15, 16:15) y generar los ficheros `oleada1.json`, `oleada2.json`, `oleada3.json`.

## 5. Handoff y criterios de aceptación independientes

- [ ] La ingesta y las consultas se ejecutan con scripts reproducibles.
- [ ] `VISTA_MUY_INTERESANTE` y la vista enmascarada se verifican con
  consultas de evidencia.
- [ ] El usuario `malackathon` se prueba en solo lectura.
- [ ] `respuestas.json` se valida con el validador oficial.
- [ ] Cada oleada publicada tiene investigación, evidencia y primer push
  válido.
- [ ] Se entrega el diagrama del modelo y snapshots opcionales para la fase
  de integración.
- [ ] Ningún componente de Vlad o Artina es requisito para certificar este
  track.
