#!/usr/bin/env bash
# Aplica o stub do Supabase + todas as migrações num banco limpo e roda os testes.
# Uso: PGHOST=... PGPORT=... PGUSER=postgres supabase/tests/rodar.sh
set -euo pipefail
cd "$(dirname "$0")/.."
DB="${TEST_DB:-mt_teste}"
psql -q -v ON_ERROR_STOP=1 -d postgres -c "drop database if exists $DB" -c "create database $DB"
psql -q -v ON_ERROR_STOP=1 -d "$DB" -f tests/supabase_stub.sql
for f in migrations/*.sql; do psql -q -v ON_ERROR_STOP=1 -d "$DB" -f "$f"; done
psql -v ON_ERROR_STOP=1 -d "$DB" -f tests/rls_e_regras.sql 2>&1 | sed -n 's/.*NOTICE:  //p; /PASSARAM/p; /ERROR/p'
