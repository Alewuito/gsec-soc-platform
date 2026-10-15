# PostgreSQL 16 + pgAudit. Imagen Debian (no Alpine): pgAudit se instala desde el repo oficial PGDG.
FROM postgres:16

RUN apt-get update \
 && apt-get install -y --no-install-recommends postgresql-16-pgaudit \
 && rm -rf /var/lib/apt/lists/* \
 # pgAudit debe estar precargado TAMBIEN durante el initdb (CREATE EXTENSION lo exige);
 # el servidor temporal del entrypoint lee el postgresql.conf generado desde esta plantilla.
 && echo "shared_preload_libraries = 'pgaudit'" >> /usr/share/postgresql/postgresql.conf.sample \
 # Directorio de logs de auditoria (volumen aparte, el volumen hereda este propietario).
 && mkdir -p /var/log/postgresql \
 && chown postgres:postgres /var/log/postgresql \
 && chmod 0750 /var/log/postgresql

COPY postgresql.conf /etc/postgresql/postgresql.conf
COPY initdb/ /docker-entrypoint-initdb.d/
