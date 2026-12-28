# File Ownership

One owner per file. Only the owner edits it.

| Owner | Paths |
|---|---|
| **Team Lead** | `package.json`, `package-lock.json`, `next.config.ts`, `tsconfig.json`, `eslint.config.mjs`, `postcss.config.mjs`, `components.json`, `.prettierrc.json`, `.gitignore`, `.env`, `.env.example`, `.claude/**`, `CLAUDE.md`, `README.md`, `docs/**` (except design and database docs below), `agency/contracts/**`, `agency/workflow/**`, `agency/reports/` (except QA), `src/app/layout.tsx`, `src/instrumentation.ts` |
| **emma-design** | `src/components/ui/**`, `src/components/shared/**`, `src/styles/**`, `public/**`, `src/app/icon.svg`, `docs/design-system.md`, `agency/reports/visual-review.md`, `src/lib/utils.ts` |
| **alex-frontend** | `src/app/**` page, layout, loading, error and not-found files **except** `src/app/layout.tsx` and `src/app/api/**`; `src/components/features/**`; `src/hooks/**`; `src/lib/api-client/**`; `src/lib/format/**` |
| **ryan-backend** | `src/app/api/**`, `src/server/**` (except `src/server/db.ts`), `src/lib/validation/**`, `src/types/**` |
| **david-database** | `prisma/**`, `prisma.config.ts`, `src/server/db.ts`, `docs/database.md`, database reset/seed helpers in `scripts/**` |
| **sophia-qa** | `tests/**`, `vitest.config.ts`, `playwright.config.ts`, `agency/reports/qa-report.md`, `agency/reports/bugs.md` |

`src/generated/**` is generated output: nobody edits it.

## Shared-by-use, single-owner

- `src/lib/validation/**` and `src/types/**`: Ryan writes, Alex imports. These are the client/server contract in code, so they must not import server-only modules.
- `src/app/page.tsx`: the starter page belongs to Alex once development starts; Alex replaces it with the dashboard.

## Needing a change in someone else's file

1. Send the owner a direct message.
2. Describe the change (what, why, expected behaviour).
3. The owner implements it.
4. The owner confirms it is available.

Dependencies: ask the Team Lead, naming the package and reason.

## Transfers

Only the Team Lead transfers ownership, by messaging both parties and noting it in the task. The transfer ends when the task completes.

## Safety

No simultaneous edits. No reverting others' work. No git operations unless the user asks. Do not touch files unrelated to your task.
