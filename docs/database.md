# Database

SQLite through Prisma 7 with `@prisma/adapter-better-sqlite3`. Owner: david-database.

| Item | Where |
|---|---|
| Schema | `prisma/schema.prisma` (models, enums, indexes) |
| Migrations | `prisma/migrations/` |
| Client (generated, not committed, never edited) | `src/generated/prisma/` |
| Client instance and code helper | `src/server/db.ts` |
| Development database | `prisma/dev.db` (`DATABASE_URL`) |
| Test databases | `prisma/test.db`, `prisma/e2e-test.db` (from `TEST_DATABASE_URL`) |

## Set up

```bash
npm run db:generate          # after clone or any schema change
npx prisma migrate deploy    # apply migrations without resetting anything
```

After a schema change, create a migration with `npm run db:migrate -- --name <change>` and then run `npm run db:generate` (Prisma 7 does not generate the client as part of `migrate dev`). If Prisma asks to reset the database, stop and ask the owner.

## Using it

```ts
import { db, nextCode } from "@/server/db";
import { LeadStage } from "@/generated/prisma/enums"; // safe to import in the browser

await db.$transaction(async (tx) => {
  const code = await nextCode(tx, "lead"); // "LD-0001"; "property" gives "PR-0001"
  return tx.lead.create({ data: { code /* , ... */ } });
});
```

- A unique violation has `error.code === "P2002"`. With this driver adapter the field names are in `error.meta.driverAdapterError.cause.constraint.fields` (for example `["phoneNormalized"]`), not in `meta.target`.
- A foreign key violation is `P2003`.
- `contains` is already case-insensitive for ASCII text; the `mode` option is not supported on SQLite.
- `_sum` over money columns is correct above 2,147,483,647 (checked with a sum of 4,000,000,000).

## Demo data

```bash
npm run db:seed                     # fills an empty database; refuses otherwise
npx tsx scripts/reset-demo.ts       # replaces unchanged demo data with a fresh set
```

Both use `DATABASE_URL`. Source: `prisma/seed.ts` and `prisma/demo/`.

- 8 salespeople, 8 lead sources, 24 properties, 120 leads (20 won, 14 lost, 4 archived), with follow-ups, site visits, notes, property links and activity history.
- The random sequence is fixed and dates are relative to the moment of seeding (IST). Exact counts of history rows can differ slightly with the time of day. Data ages: reset to get fresh "today" items.
- Lead phones are `+916000001001` onwards, salespeople `+916000009001` onwards; emails use `example.com`.

Reset safety: it only touches a database created by the demo seed (`AgencySettings.demoSeededAt`). If any record was added or edited since, it changes nothing. `--discard-changes` overrides that and must only be used with the owner's permission. It never runs automatically.

## Test database

Tests never use the development database. `tests/helpers/test-db.ts` (sophia-qa) deletes the test file and runs `prisma migrate deploy` with `DATABASE_URL` pointed at it. `src/server/db.ts` also throws if it is loaded under Vitest with a `dev.db` URL.

To build one by hand:

```bash
DATABASE_URL="file:./prisma/test.db" npx prisma migrate deploy
```

## Relationships

- `Lead` belongs to one `LeadSource` and optionally one `Salesperson`.
- `Lead` has many `Note`, `FollowUp`, `SiteVisit`, `Activity` and `LeadProperty` rows.
- `Property` is linked to leads through `LeadProperty` (unique per pair) and hosts `SiteVisit` rows.
- `Salesperson` performs `FollowUp` and `SiteVisit` rows and may author notes and activities.
- `AgencySettings` is a single row (`id = "default"`). `Counter` holds the code sequences.

## Integrity rules

- Deleting a lead cascades to its children. Deleting a source, property or salesperson that is referenced is refused (`Restrict`). The application archives or deactivates instead of deleting.
- `Lead.phoneNormalized` is unique across active and archived leads.
- Money ranges, phone format, visit overlap and deal closure fields are enforced in the service layer, not by database constraints.

## Verification (D5, 26 December 2026)

Run on a copy of the seeded `dev.db`, calling the service functions directly (no HTTP server or browser).

| Check | Result |
|---|---|
| `pragma integrity_check`, foreign key check | ok, 0 violations |
| Overlapping scheduled visits, scheduled visits on sold/inactive property, inconsistent won/lost fields, inverted budgets | 0 each, after the write tests |
| 5 concurrent creates with one phone number | 1 created, 4 `DUPLICATE_PHONE` |
| 5 concurrent creates with distinct numbers | 5 created, sequential codes |
| 5 concurrent visits for one salesperson and slot | 1 created, 4 `SCHEDULE_CONFLICT` |
| Data written by one process, read by a new one | present |
| Query plans for phone, stage, follow-up due, visit slot and activity lookups | each uses its index |

Query time, five runs each: every dashboard, list, detail, pipeline, export, team and report call had a median under 3 ms; the slowest single (first) call was the dashboard at 61 ms. This excludes HTTP and page rendering, and only covers demo-sized data.

The concurrency guarantees assume one application process. Persistence across a restart of the running app (AC-25) is checked at final verification.
