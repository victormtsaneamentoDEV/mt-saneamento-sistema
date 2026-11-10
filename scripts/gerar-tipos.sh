#!/usr/bin/env bash
# Regenera apps/web/src/lib/supabase/tipos-banco.ts a partir do banco (Management API do Supabase).
set -euo pipefail
: "${SUPABASE_ACCESS_TOKEN:?defina SUPABASE_ACCESS_TOKEN}" "${SUPABASE_PROJECT_REF:?defina SUPABASE_PROJECT_REF}"
DESTINO="$(dirname "$0")/../apps/web/src/lib/supabase/tipos-banco.ts"
curl -sSf -H "Authorization: Bearer ${SUPABASE_ACCESS_TOKEN}" \
  "https://api.supabase.com/v1/projects/${SUPABASE_PROJECT_REF}/types/typescript?included_schemas=public" |
  python3 -c "import sys,json; sys.stdout.write(json.load(sys.stdin)['types'])" > "$DESTINO.tmp"
mv "$DESTINO.tmp" "$DESTINO"
echo "Tipos atualizados em $DESTINO"
