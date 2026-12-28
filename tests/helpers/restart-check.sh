#!/bin/sh
# AC-25: a record written before a server restart is still there afterwards.
# Uses prisma/e2e-test.db and port 3100. Run from the project root.
set -e
export DATABASE_URL="file:./prisma/e2e-test.db"
npx tsx tests/helpers/prepare-e2e.ts >/dev/null
base=http://localhost:3100
start() {
  node node_modules/next/dist/bin/next dev --port 3100 >/dev/null 2>&1 &
  server=$!
  until curl -sf "$base/api/settings" >/dev/null; do sleep 1; done
}
stop() {
  kill "$server"
  wait "$server" 2>/dev/null || true
  while curl -s "$base" >/dev/null 2>&1; do sleep 1; done
}
start
source_id=$(curl -sf "$base/api/lead-sources" | node -pe 'JSON.parse(require("fs").readFileSync(0)).data[0].id')
curl -sf -X POST "$base/api/leads" -H 'content-type: application/json' \
  -d "{\"fullName\":\"Restart Testcase\",\"phone\":\"98480 11111\",\"city\":\"Hyderabad\",\"propertyType\":\"VILLA\",\"sourceId\":\"$source_id\"}" >/dev/null
stop
echo "server stopped and restarting"
start
found=$(curl -sf "$base/api/leads?q=Restart%20Testcase" | node -pe 'JSON.parse(require("fs").readFileSync(0)).meta.total')
stop
echo "leads found after restart: $found"
test "$found" = 1
