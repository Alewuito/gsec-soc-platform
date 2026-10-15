-- Se ejecuta UNA vez (volumen vacio), como el superusuario POSTGRES_USER, sobre POSTGRES_DB.
-- Las credenciales vienen del entorno del contenedor (\getenv): no aparecen en la linea de
-- comandos ni hace falta escaparlas a mano.
\set ON_ERROR_STOP on

\getenv admin_user POSTGRES_USER
\getenv db         POSTGRES_DB
\getenv ro_user    DB_RO_USER
\getenv ro_pass    DB_RO_PASSWORD
\getenv rw_user    DB_RW_USER
\getenv rw_pass    DB_RW_PASSWORD

-- Los tres usuarios tienen que ser distintos, si no el reparto de permisos no tiene sentido.
SELECT (:'ro_user' <> :'rw_user' AND :'ro_user' <> :'admin_user' AND :'rw_user' <> :'admin_user') AS roles_ok \gset
\if :roles_ok
\else
  DO $$ BEGIN RAISE EXCEPTION 'POSTGRES_USER, DB_RO_USER y DB_RW_USER deben ser distintos'; END $$;
\endif

-- ---- Roles ---------------------------------------------------------------------------
SELECT format('CREATE ROLE %I LOGIN PASSWORD %L NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION',
              :'ro_user', :'ro_pass') \gexec
SELECT format('CREATE ROLE %I LOGIN PASSWORD %L NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION',
              :'rw_user', :'rw_pass') \gexec

-- Rol sin login para la auditoria por objeto de pgAudit (pgaudit.role = 'auditor').
-- Todo lo que se le conceda a 'auditor' se audita tambien en lectura, p. ej.:
--   GRANT SELECT ON ocsf.event TO auditor;
CREATE ROLE auditor NOLOGIN;

ALTER ROLE :"ro_user" SET default_transaction_read_only = on;
ALTER ROLE :"ro_user" SET search_path = ocsf, public;
ALTER ROLE :"rw_user" SET search_path = ocsf, public;

-- ---- Esquemas ------------------------------------------------------------------------
CREATE SCHEMA ocsf;    -- eventos normalizados (dataset)
CREATE SCHEMA audit;   -- auditoria de filas: solo accesible para el admin

REVOKE ALL ON DATABASE :"db" FROM PUBLIC;
REVOKE ALL ON SCHEMA public, ocsf, audit FROM PUBLIC;

GRANT CONNECT ON DATABASE :"db" TO :"ro_user", :"rw_user";
GRANT USAGE ON SCHEMA public, ocsf TO :"ro_user", :"rw_user";
-- Nadie salvo el admin tiene CREATE (el DDL queda siempre en manos del admin) ni acceso a 'audit'.

-- ---- Permisos por defecto para las tablas que cree el admin a partir de ahora ----------
ALTER DEFAULT PRIVILEGES FOR ROLE :"admin_user" IN SCHEMA public, ocsf
  GRANT SELECT ON TABLES TO :"ro_user";
ALTER DEFAULT PRIVILEGES FOR ROLE :"admin_user" IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO :"rw_user";
ALTER DEFAULT PRIVILEGES FOR ROLE :"admin_user" IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO :"rw_user";
-- 'ocsf' es la evidencia: el rol r/w solo puede leer e insertar (carga del dataset), nunca
-- modificar ni borrar. Cualquier UPDATE/DELETE/TRUNCATE ahi requiere al admin y queda auditado.
ALTER DEFAULT PRIVILEGES FOR ROLE :"admin_user" IN SCHEMA ocsf
  GRANT SELECT, INSERT ON TABLES TO :"rw_user";
