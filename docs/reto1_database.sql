-- =============================================================================
-- RETO 1: MODELO DE DATOS, VISTAS Y CONTROL DE ACCESO — DUCKDB / GSEC SOC
-- IV Malackathon — Incidente en el GSEC
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. VISTA OBLIGATORIA: VISTA_MUY_INTERESANTE
-- -----------------------------------------------------------------------------
-- Propósito:
--   Cruza los registros de auditoría de la base de datos (dbaudit) con el inventario
--   de personas objetivo (inv_personas_objetivo) y el inventario de casos clasificados (inv_casos).
--   Detecta de forma unívoca accesos o consultas SQL ejecutadas por analistas que
--   NO tienen asignado el caso clasificado como TLP:RED.
-- Evidencia forense revelada:
--   El analista 'pnavarrol' desde 'ws-int-044' consultó información confidencial
--   del objetivo 'T-2048771' (Joaquín Escalona Ferrer) correspondiente al caso
--   TLP:RED 'C-2026-0417', asignado en exclusividad al analista 'mruizc'.
-- -----------------------------------------------------------------------------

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

-- -----------------------------------------------------------------------------
-- 2. ENMASCARAMIENTO DINÁMICO TLP:RED PARA EVALUADOR 'malackathon'
-- -----------------------------------------------------------------------------
-- Propósito:
--   Protege la identidad de personas objetivo de inteligencia y fuentes TLP:RED.
--   Enmascara nombre, apellidos y email cuando el registro está clasificado
--   como confidencial (confidencial = TRUE).
-- -----------------------------------------------------------------------------

CREATE OR REPLACE VIEW inv_personas_objetivo_masked AS
SELECT 
    target_id,
    CASE 
        WHEN confidencial THEN '*** CONFIDENCIAL TLP:RED ***' 
        ELSE nombre 
    END AS nombre,
    CASE 
        WHEN confidencial THEN '*** ENMASCARADO ***' 
        ELSE apellidos 
    END AS apellidos,
    CASE 
        WHEN confidencial THEN 'anonimizado@gsec-lab.test' 
        ELSE email 
    END AS email,
    organizacion,
    pais,
    case_id,
    confidencial
FROM inv_personas_objetivo;

-- -----------------------------------------------------------------------------
-- 3. CONTROL DE ACCESO Y SEGURIDAD DEL REPOSITORIO
-- -----------------------------------------------------------------------------
-- Usuario evaluador: 'malackathon'
-- Contraseña requerida: 'Mlk.2026_xxxxxxx'
-- Nivel de privilegios: Solo lectura (READ ONLY).
--
-- En DuckDB (motor OLAP embebido), el aislamiento y modo solo lectura
-- se garantiza abriendo la conexión con la bandera `read_only = true` o
-- configurando el pragma de base de datos:
--   PRAGMA default_access_mode = 'read_only';
--
-- Para servidores RDBMS (PostgreSQL / ClickHouse) con control de usuarios SQL:
--   CREATE USER malackathon WITH PASSWORD 'Mlk.2026_xxxxxxx';
--   GRANT CONNECT ON DATABASE incidente_gsec TO malackathon;
--   GRANT USAGE ON SCHEMA public TO malackathon;
--   GRANT SELECT ON ALL TABLES IN SCHEMA public TO malackathon;
--   GRANT SELECT ON VISTA_MUY_INTERESANTE TO malackathon;
--   GRANT SELECT ON inv_personas_objetivo_masked TO malackathon;
--   REVOKE SELECT ON inv_personas_objetivo FROM malackathon; -- Forzar vista enmascarada
-- -----------------------------------------------------------------------------
