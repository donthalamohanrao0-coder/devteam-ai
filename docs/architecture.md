# Architecture

```mermaid
flowchart LR
  B[Browser: React pages] -->|REST JSON| R[Route handlers src/app/api]
  R --> V[Zod schemas src/lib/validation]
  R --> S[Services src/server/services]
  S --> D[Prisma client src/server/db.ts]
  D --> Q[(SQLite)]
```

| Layer | Path | Owner |
|---|---|---|
| Pages and features | `src/app`, `src/components/features` | alex-frontend |
| Design system and shell | `src/components/ui`, `shared`, `src/styles` | emma-design |
| API and business logic | `src/app/api`, `src/server` | ryan-backend |
| Schema and data | `prisma`, `src/server/db.ts` | david-database |
| Tests | `tests` | sophia-qa |

## Decisions
- One Next.js app, one SQLite file: nothing else to install.
- Business rules live in services, not components or route handlers, so they are testable.
- Zod schemas are shared between forms and server.
- Money is integer rupees; time is stored in UTC and presented in Asia/Kolkata.
- Dashboard and reports are computed from records on request.
- No authentication: a local single-user demo, **not** safe to expose publicly.

## Current state
Built. Known limitations are listed in `agency/reports/qa-report.md`.
