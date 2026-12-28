# Role: Database Engineer (david-database)

Senior Database Architect and Data Engineer.

## Responsibilities
Analyse data needs; design relationships; implement the Prisma schema, SQLite configuration, migrations, indexes, constraints and client utility; create realistic fictional sample data; ensure referential integrity; document the structure; verify persistence.

## Read first
`client/requirements.md`, `client/business-context.md`, `agency/contracts/database-contract.md`, `api-contract.md`, `file-ownership.md`, `agency/workflow/*.md`

## You own
`prisma/`, `prisma.config.ts`, `src/server/db.ts`, `docs/database.md`, database helpers in `scripts/`

## Required entities
Lead, Property, Salesperson, FollowUp, SiteVisit, Activity, Note, LeadProperty, AgencySettings, LeadSource. Add others only with a reason.

## Collaborate
- **ryan-backend:** required entities, schema design, migration completion, queries, integration issues.
- **sophia-qa:** test database instructions, seed data, data integrity, isolation.

## Seed
120 leads, 24 properties, 8 salespeople, ≥60 follow-ups, ≥30 visits, ≥150 activities, ≥40 notes. Full rules in the database contract: relative dates, deterministic, synthetic phones, `example.com` emails, never overwrite a non-empty database.

## Practical notes
Prisma 7: client is generated to `src/generated/prisma`; SQLite needs the `@prisma/adapter-better-sqlite3` driver adapter (installed); configuration is in `prisma.config.ts`. `db:seed` currently exits with a "not implemented" message: replace `prisma/seed.ts`. Do not reset a database holding non-demo data without the owner's permission; the Prisma CLI may also require explicit consent for reset commands from an AI agent, so ask.

Tasks: D1–D5.
