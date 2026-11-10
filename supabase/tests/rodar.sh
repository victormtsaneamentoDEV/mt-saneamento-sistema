#!/usr/bin/env bash
# Aplica o stub do Supabase + todas as migrações num banco limpo e roda os testes (tests/NN_*.sql, em ordem).
# Uso: PGHOST=... PGPORT=... PGUSER=postgres supabase/tests/rodar.sh
set -euo pipefail
cd "$(dirname "$0")/.."
DB="${TEST_DB:-mt_teste}"
psql -q -v ON_ERROR_STOP=1 -d postgres -c "drop database if exists $DB" -c "create database $DB" 2>/dev/null
psql -q -v ON_ERROR_STOP=1 -d "$DB" -f tests/supabase_stub.sql
# Migração com erro para tudo (antes o erro era escondido e o teste seguia sem a migração).
for f in migrations/*.sql; do
  saida=$(psql -q -v ON_ERROR_STOP=1 -d "$DB" -f "$f" 2>&1) || { echo "$saida"; echo "MIGRAÇÃO FALHOU: $f"; exit 1; }
  echo "$saida" | grep -v "already exists, skipping" | grep -v "^$" || true
done
total=0
for f in tests/[0-9][0-9]_*.sql; do
  saida=$(psql -v ON_ERROR_STOP=1 -d "$DB" -f "$f" 2>&1) || { echo "$saida" | sed -n 's/.*NOTICE:  //p; /ERROR/p'; echo "FALHOU em $f"; exit 1; }
  echo "$saida" | sed -n 's/.*NOTICE:  //p'
  total=$((total + $(echo "$saida" | grep -c "NOTICE:  ok - ")))
done
echo "TODOS OS TESTES DO BANCO PASSARAM ($total verificações)"
