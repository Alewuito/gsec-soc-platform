-- Auditoria. Dos capas complementarias:
--   1) pgAudit (log JSON en el volumen de logs): QUIEN ejecuto QUE sentencia, DDL, roles.
--   2) audit.row_log (tabla append-only): QUE cambio en cada fila (valores antes/despues).
\set ON_ERROR_STOP on

CREATE EXTENSION pgaudit;

-- ---- Registro de cambios por fila ----------------------------------------------------
CREATE TABLE audit.row_log (
  id               bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  changed_at       timestamptz NOT NULL DEFAULT clock_timestamp(),
  txid             bigint      NOT NULL,          -- correlacion con el log de pgAudit
  backend_pid      integer     NOT NULL,          -- idem
  db_user          text        NOT NULL,          -- session_user: quien inicio sesion
  effective_role   text        NOT NULL,          -- rol activo si hubo SET ROLE ('none' si no)
  application_name text,
  client_addr      inet,
  schema_name      text        NOT NULL,
  table_name       text        NOT NULL,
  op               text        NOT NULL CHECK (op IN ('INSERT','UPDATE','DELETE','TRUNCATE')),
  old_data         jsonb,                          -- fila completa antes (UPDATE/DELETE)
  new_data         jsonb,                          -- fila completa despues (INSERT/UPDATE)
  changed_fields   jsonb                           -- UPDATE: {"col": {"old": .., "new": ..}}
);
CREATE INDEX row_log_time_idx  ON audit.row_log (changed_at);
CREATE INDEX row_log_table_idx ON audit.row_log (schema_name, table_name, changed_at);
CREATE INDEX row_log_user_idx  ON audit.row_log (db_user, changed_at);

-- Solo se inserta a traves del trigger (SECURITY DEFINER); nadie puede forjar ni editar filas.
CREATE FUNCTION audit.deny_change() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'audit.% es append-only (% denegado)', TG_TABLE_NAME, TG_OP
    USING ERRCODE = 'insufficient_privilege';
END $$;

CREATE TRIGGER row_log_immutable   BEFORE UPDATE OR DELETE ON audit.row_log
  FOR EACH ROW       EXECUTE FUNCTION audit.deny_change();
CREATE TRIGGER row_log_no_truncate BEFORE TRUNCATE         ON audit.row_log
  FOR EACH STATEMENT EXECUTE FUNCTION audit.deny_change();

CREATE FUNCTION audit.row_change() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
DECLARE
  old_j jsonb;
  new_j jsonb;
  diff  jsonb;
BEGIN
  IF TG_OP = 'TRUNCATE' THEN
    NULL;
  ELSIF TG_OP = 'INSERT' THEN
    new_j := to_jsonb(NEW);
  ELSIF TG_OP = 'DELETE' THEN
    old_j := to_jsonb(OLD);
  ELSE  -- UPDATE
    old_j := to_jsonb(OLD);
    new_j := to_jsonb(NEW);
    SELECT jsonb_object_agg(n.key, jsonb_build_object('old', o.value, 'new', n.value))
      INTO diff
      FROM jsonb_each(new_j) n
      LEFT JOIN jsonb_each(old_j) o USING (key)
     WHERE n.value IS DISTINCT FROM o.value;
    IF diff IS NULL THEN        -- UPDATE sin cambios reales: no hay nada que auditar
      RETURN NULL;
    END IF;
  END IF;

  INSERT INTO audit.row_log
    (txid, backend_pid, db_user, effective_role, application_name, client_addr,
     schema_name, table_name, op, old_data, new_data, changed_fields)
  VALUES
    (txid_current(), pg_backend_pid(), session_user, current_setting('role'),
     NULLIF(current_setting('application_name'), ''), inet_client_addr(),
     TG_TABLE_SCHEMA, TG_TABLE_NAME, TG_OP, old_j, new_j, diff);
  RETURN NULL;
END $$;

-- ---- Que tablas se auditan --------------------------------------------------------------
-- audit_insert = false: se auditan UPDATE/DELETE/TRUNCATE pero no cada INSERT. Para 'ocsf'
-- (carga masiva de millones de filas) el INSERT queda registrado por pgAudit como sentencia.
CREATE TABLE audit.schema_config (
  schema_name  text PRIMARY KEY,
  audit_insert boolean NOT NULL DEFAULT true
);
INSERT INTO audit.schema_config VALUES ('public', true), ('ocsf', false);

CREATE FUNCTION audit.enable_row_audit(tbl regclass, audit_insert boolean DEFAULT true)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
BEGIN
  -- Las particiones heredan el trigger de la tabla padre; evitar duplicados.
  IF EXISTS (SELECT 1 FROM pg_class WHERE oid = tbl AND (relispartition OR relkind NOT IN ('r','p'))) THEN
    RETURN;
  END IF;
  EXECUTE format('CREATE OR REPLACE TRIGGER audit_row AFTER %s ON %s FOR EACH ROW EXECUTE FUNCTION audit.row_change()',
                 CASE WHEN audit_insert THEN 'INSERT OR UPDATE OR DELETE' ELSE 'UPDATE OR DELETE' END, tbl);
  EXECUTE format('CREATE OR REPLACE TRIGGER audit_trunc AFTER TRUNCATE ON %s FOR EACH STATEMENT EXECUTE FUNCTION audit.row_change()', tbl);
END $$;

-- Engancha el trigger automaticamente a toda tabla nueva de los esquemas configurados.
CREATE FUNCTION audit.on_create_table() RETURNS event_trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
DECLARE
  r   record;
  cfg audit.schema_config;
BEGIN
  FOR r IN SELECT * FROM pg_event_trigger_ddl_commands()
            WHERE object_type = 'table'
              AND command_tag IN ('CREATE TABLE', 'CREATE TABLE AS', 'SELECT INTO')
  LOOP
    SELECT * INTO cfg FROM audit.schema_config WHERE schema_name = r.schema_name;
    IF FOUND THEN
      PERFORM audit.enable_row_audit(r.objid::regclass, cfg.audit_insert);
    END IF;
  END LOOP;
END $$;

CREATE EVENT TRIGGER audit_attach_row_trigger ON ddl_command_end
  WHEN TAG IN ('CREATE TABLE', 'CREATE TABLE AS', 'SELECT INTO')
  EXECUTE FUNCTION audit.on_create_table();

-- Nadie salvo el propietario (admin) puede ejecutar nada de esto directamente.
REVOKE ALL ON FUNCTION audit.row_change(), audit.enable_row_audit(regclass, boolean),
                       audit.on_create_table(), audit.deny_change() FROM PUBLIC;
