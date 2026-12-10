#!/usr/bin/env bash
# Applies the migrations and seed to a fresh Postgres database and runs the
# security and workflow tests. Needs psql and a server you can create databases on:
#   PGHOST=localhost PGUSER=postgres scripts/test-db.sh
set -euo pipefail
cd "$(dirname "$0")/.."
DB="${TEST_DB:-retailmind_test}"
export SEED_DEMO_PASSWORD="${SEED_DEMO_PASSWORD:-local-test-only}"
psql -q -v ON_ERROR_STOP=1 -d postgres -c "drop database if exists $DB" -c "create database $DB"
[ -f supabase/seed.sql ] || npx tsx scripts/generate-seed-sql.ts
for f in supabase/tests/00_auth_stub.sql supabase/migrations/*.sql supabase/seed.sql supabase/tests/10_security.sql; do
  echo "→ $f"
  # Query results are noise; NOTICE lines (stderr) report each check.
  psql -X -q -v ON_ERROR_STOP=1 -d "$DB" -f "$f" > /dev/null
done
echo "All database tests passed."
