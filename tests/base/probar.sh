#!/usr/bin/env bash
# Crea la base de AUNARA en un Postgres descartable y prueba sus permisos.
# Necesita psql y la dirección de ese Postgres en PRUEBAS_DB. Con Docker:
#   docker run --rm -d --name aunara-pruebas -e POSTGRES_PASSWORD=pruebas -p 54329:5432 postgres:17
#   PRUEBAS_DB=postgresql://postgres:pruebas@localhost:54329/postgres npm run test:base
#   docker stop aunara-pruebas
# Nunca la apuntes a tu proyecto de Supabase: crea usuarios y datos de mentira.
set -euo pipefail
cd "$(dirname "$0")/../.."
: "${PRUEBAS_DB:?Falta PRUEBAS_DB: la dirección de un Postgres vacío y descartable (ver tests/base/probar.sh)}"

if [ -n "$(psql "$PRUEBAS_DB" -Atc "select 1 from pg_namespace where nspname in ('auth', 'prueba')")" ]; then
  echo "Esa base no está vacía: usá una nueva. No se tocó nada." >&2
  exit 1
fi

sql() { PGOPTIONS='-c client_min_messages=warning' psql "$PRUEBAS_DB" -v ON_ERROR_STOP=1 -q -o /dev/null -f "$1"; }
sql tests/base/supabase-minimo.sql
for archivo in supabase/migrations/*.sql; do
  sql "$archivo"
  sql "$archivo" # se tiene que poder volver a correr
done
echo "✔ El SQL corre, y se puede volver a correr"
psql "$PRUEBAS_DB" -X -f tests/base/permisos.sql | grep -v '^$'
