#!/usr/bin/env bash
# Roda SQL no projeto Supabase pela API de gerenciamento.
#   SUPABASE_ACCESS_TOKEN=sbp_... SUPABASE_PROJECT_REF=xxxx scripts/supabase-sql.sh arquivo.sql
#   SUPABASE_ACCESS_TOKEN=sbp_... SUPABASE_PROJECT_REF=xxxx scripts/supabase-sql.sh -c "select 1"
# Aplicar todas as migrações (cada uma é registrada em supabase_migrations.schema_migrations):
#   for f in supabase/migrations/*.sql; do scripts/supabase-sql.sh "$f"; done
set -euo pipefail
: "${SUPABASE_ACCESS_TOKEN:?defina SUPABASE_ACCESS_TOKEN (token pessoal sbp_...)}"
: "${SUPABASE_PROJECT_REF:?defina SUPABASE_PROJECT_REF (id do projeto)}"
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
if [ "${1:-}" = "-c" ]; then printf '%s' "$2" > "$tmp/q.sql"; else cp "$1" "$tmp/q.sql"; fi
if [ "${1:-}" != "-c" ] && [[ "$(basename "$1")" =~ ^([0-9]{14})_(.+)\.sql$ ]]; then
  printf '\ncreate schema if not exists supabase_migrations;\ncreate table if not exists supabase_migrations.schema_migrations (version text primary key, statements text[], name text);\ninsert into supabase_migrations.schema_migrations (version, name) values (%s, %s) on conflict do nothing;\n' \
    "'${BASH_REMATCH[1]}'" "'${BASH_REMATCH[2]}'" >> "$tmp/q.sql"
fi
python3 -c 'import json,sys; print(json.dumps({"query": open(sys.argv[1]).read()}))' "$tmp/q.sql" > "$tmp/q.json"
curl -sS --fail-with-body -X POST \
  -H "Authorization: Bearer $SUPABASE_ACCESS_TOKEN" -H "Content-Type: application/json" \
  --data @"$tmp/q.json" "https://api.supabase.com/v1/projects/$SUPABASE_PROJECT_REF/database/query"
echo
