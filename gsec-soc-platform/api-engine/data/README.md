# Este directorio almacena los archivos JSON generados por cmd/generator.
# Los archivos tendrán el formato: day_01.json, day_02.json, ..., day_30.json
#
# DuckDB los ingiere directamente con:
#   SELECT * FROM read_json_auto('data/day_*.json')
#
# NO subir estos archivos a Git (están en .gitignore por su tamaño).
# Se regeneran ejecutando: go run ./cmd/generator
