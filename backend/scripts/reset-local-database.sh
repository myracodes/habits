#!/bin/sh
# Empties the local database: the habits, categories, check-ins, pauses and preferences of every
# account. The tables and Flyway's history stay, so the API keeps running; `npm run dev-data`, in
# frontend/, then fills it again. Run it while the API runs: sh scripts/reset-local-database.sh, in
# backend/.
#
# It goes through Docker Compose, to the database of compose.yaml: it cannot reach Supabase's.
set -eu
cd "$(dirname "$0")/.."

if [ -z "$(docker compose ps --quiet --status running postgres)" ]; then
    echo "The local database is not running: start the API first (./mvnw spring-boot:run)." >&2
    exit 1
fi

printf "Delete every habit, category, check-in, pause and preference of the local database, for every account? [y/N] "
read -r answer
if [ "$answer" != "y" ]; then
    echo "Nothing deleted."
    exit 0
fi

# Every table of the schema but Flyway's history: a table added by a later migration is emptied too.
docker compose exec -T postgres psql --username=habits --dbname=habits --quiet \
    --variable=ON_ERROR_STOP=1 <<'SQL'
DO $$
DECLARE
    tables text;
BEGIN
    SELECT string_agg(format('%I.%I', schemaname, tablename), ', ')
    INTO tables
    FROM pg_tables
    WHERE schemaname = 'habits' AND tablename <> 'flyway_schema_history';
    IF tables IS NOT NULL THEN
        EXECUTE 'TRUNCATE ' || tables;
    END IF;
END
$$;
SQL
echo "Local database emptied."
