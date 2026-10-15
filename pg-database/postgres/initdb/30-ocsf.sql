-- Esquema destino de la normalizacion OCSF. Las tablas se crean como admin: heredan los
-- permisos por defecto de 10-roles (ro: SELECT; rw: SELECT+INSERT) y el trigger de auditoria.
\set ON_ERROR_STOP on

-- Un evento por fila. Las columnas planas son un subconjunto "promovido" para consultar e
-- indexar rapido; `event` contiene el evento OCSF completo y anidado (incluido `unmapped`).
CREATE TABLE ocsf.event (
  id             bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  time           timestamptz,                    -- OCSF `time` (NULL si no se pudo parsear)
  class_uid      integer  NOT NULL,
  class_name     text     NOT NULL,
  category_uid   integer  NOT NULL,
  category_name  text     NOT NULL,
  activity_id    integer  NOT NULL,
  activity_name  text,
  type_uid       integer  NOT NULL,              -- class_uid * 100 + activity_id
  severity_id    smallint NOT NULL DEFAULT 0,
  status_id      smallint,
  action_id      smallint,
  message        text,
  src_ip         inet,
  src_port       integer,
  dst_ip         inet,
  dst_port       integer,
  protocol_name  text,
  user_name      text,
  hostname       text,                           -- dispositivo donde ocurre / host origen
  -- Procedencia: de que fichero y fila del dataset viene
  source         text     NOT NULL,              -- carpeta de la fuente (firewall, proxy, ...)
  dataset_tag    text     NOT NULL,              -- public | wave1 | wave2 | wave3
  source_file    text     NOT NULL,
  source_row     bigint   NOT NULL,
  event          jsonb    NOT NULL
);
CREATE INDEX event_time_idx   ON ocsf.event (time);
CREATE INDEX event_class_idx  ON ocsf.event (class_uid, time);
CREATE INDEX event_src_ip_idx ON ocsf.event (src_ip);
CREATE INDEX event_dst_ip_idx ON ocsf.event (dst_ip);
CREATE INDEX event_user_idx   ON ocsf.event (user_name);
CREATE INDEX event_source_idx ON ocsf.event (dataset_tag, source);

-- Fuentes de contexto (inventario, usuarios, ...): datos de referencia, no eventos.
-- Se guardan tal cual en JSON hasta decidir su mapeo a objetos OCSF (device, user, ...).
CREATE TABLE ocsf.context (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  source      text   NOT NULL,
  dataset_tag text   NOT NULL,
  source_file text   NOT NULL,
  source_row  bigint NOT NULL,
  data        jsonb  NOT NULL
);
CREATE INDEX context_source_idx ON ocsf.context (dataset_tag, source);

-- Control de la carga: un registro por fichero (reanudable) y por release completada.
CREATE TABLE ocsf.load_log (
  id            bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  dataset_tag   text        NOT NULL,
  source        text        NOT NULL,
  source_file   text        NOT NULL,
  kind          text        NOT NULL CHECK (kind IN ('event', 'context')),
  class_uid     integer,
  rows_loaded   bigint      NOT NULL,
  ocsf_version  text        NOT NULL,
  loaded_at     timestamptz NOT NULL DEFAULT now(),
  loaded_by     text        NOT NULL DEFAULT session_user,
  UNIQUE (dataset_tag, source_file)
);

CREATE TABLE ocsf.dataset_state (
  dataset_tag  text PRIMARY KEY,
  files        integer     NOT NULL,
  rows_loaded  bigint      NOT NULL,
  completed_at timestamptz NOT NULL DEFAULT now()
);
