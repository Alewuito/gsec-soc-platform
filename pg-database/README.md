# PostgreSQL auditado + dataset GSEC normalizado a OCSF

## Arranque
```bash
cp .env.example .env        # cambia TODAS las contraseñas
docker compose up -d --build
docker compose logs -f dataset-loader     # progreso de descarga + carga (~una vez)
```
`dataset-loader` clona el repo del reto, ejecuta `starter-kit/fetch_dataset.py` (descarga + SHA-256),
normaliza a OCSF y carga en `ocsf.event`. Es idempotente: en arranques posteriores sale enseguida.

## Usuarios
| Rol | Variables | Puede |
|---|---|---|
| admin | `POSTGRES_USER/PASSWORD` | Todo (DDL, leer `audit.*`) |
| r/w | `DB_RW_USER/PASSWORD` | DML en `public`; en `ocsf` solo SELECT+INSERT |
| solo lectura | `DB_RO_USER/PASSWORD` | SELECT en `public` y `ocsf` |

## Auditoría
- **Quién ejecutó qué** (sentencias, DDL, roles, conexiones, logins fallidos): pgAudit → JSON en el volumen `pglogs`
  `docker compose exec postgres sh -c 'cat /var/log/postgresql/*.json' | jq -c 'select(.message|startswith("AUDIT"))'`
- **Qué cambió en cada fila** (antes/después): `audit.row_log` (solo admin; append-only). Se engancha solo a las tablas
  nuevas de `public` (INSERT/UPDATE/DELETE) y `ocsf` (UPDATE/DELETE). Para otro esquema: `INSERT INTO audit.schema_config`.
  ```sql
  SELECT changed_at, db_user, op, table_name, changed_fields FROM audit.row_log ORDER BY id DESC LIMIT 20;
  ```
- Auditar lecturas de una tabla concreta: `GRANT SELECT ON ocsf.event TO auditor;`

## OCSF
```bash
docker compose run --rm dataset-loader inspect [fuente]   # que columnas se mapean y cuales no
```
Edita `loader/mappings.yaml` para corregir clase o columnas de una fuente (ver instrucciones dentro).
