# Task Plan

The Team Lead turns each row into a native task (`TaskCreate`), then sets owner and `blockedBy` with `TaskUpdate`. After that, the **native task list is the authoritative state**; this file is only the plan.

Each task description must include: files, acceptance criteria (AC IDs) and the completion evidence.

## emma-design

| ID | Task | Depends on | Files | Acceptance | Evidence |
|---|---|---|---|---|---|
| E1 | Design tokens, chart palette, type scale | — | `src/styles`, `docs/design-system.md` | Matches design contract | Doc and tokens |
| E2 | Core UI components (button, input, select, badge, dialog, drawer, dropdown, tabs, toast, skeleton) | E1 | `src/components/ui` | Accessible, typed props | typecheck; props sent to Alex |
| E3 | App shell: collapsible sidebar, top bar, breadcrumbs, footer | E1 | `src/components/shared` | All nav items, responsive | Alex wired it in |
| E4 | Data table, form field, metric tile, chart panel, empty/error states | E2 | `src/components/shared` | AC-23 | Props sent to Alex |
| E5 | Visual and responsive review of the integrated app | A5 | `agency/reports/visual-review.md` | AC-22, AC-24 | Report; fixes confirmed |

## david-database

| ID | Task | Depends on | Files | Acceptance | Evidence |
|---|---|---|---|---|---|
| D1 | Finalise models and relationships with Ryan | — | contract proposal | Covers all modules | Agreement message |
| D2 | Prisma schema, `src/server/db.ts`, indexes | D1 | `prisma`, `src/server/db.ts` | Database contract | `prisma validate` |
| D3 | Migration, client generation, test-database instructions | D2 | `prisma/migrations`, `docs/database.md` | Migrates a fresh DB | Command output; Ryan and Sophia told |
| D4 | Deterministic seed with safe reset | D3 | `prisma/seed.ts`, `scripts` | AC-26 | Row counts |
| D5 | Verify integrity, query performance, persistence | D4, R3 | `docs/database.md` | AC-25 | Query results |

## ryan-backend

| ID | Task | Depends on | Files | Acceptance | Evidence |
|---|---|---|---|---|---|
| R1 | Confirm API contract; publish types and Zod schemas | — | `src/types`, `src/lib/validation` | Alex agrees | Agreement message |
| R2 | Leads, notes, activities, properties APIs | D3, R1 | `src/app/api`, `src/server` | AC-01–06, 10, 11, 15 | Endpoint calls; handoff to Alex |
| R3 | Pipeline, follow-up, site visit APIs | R2 | same | AC-07–09, 12–14 | Endpoint calls |
| R4 | Team, settings, lead sources, dashboard, reports, CSV | R2 | same | AC-16–21 | Endpoint calls |
| R5 | Integration and validation fixes | R3, R4 | same | Error shape consistent | Bugs closed |

## alex-frontend

| ID | Task | Depends on | Files | Acceptance | Evidence |
|---|---|---|---|---|---|
| A1 | Routes, app layout, navigation, API client, formatters | — (uses E3 when ready) | `src/app`, `src/lib/api-client`, `src/lib/format` | All nine routes | Pages load |
| A2 | Dashboard and charts | A1, R4 | `src/components/features/dashboard` | AC-19, 20 | Live data |
| A3 | Lead and property management, drawer, timeline | A1, R2 | `features/leads`, `features/properties` | AC-01–06, 10, 11, 15 | Flows work |
| A4 | Pipeline, follow-ups, site visits | A1, R3 | `features/pipeline`, `features/follow-ups`, `features/site-visits` | AC-07–09, 12–14 | Flows work |
| A5 | Team, reports, settings; remove fixtures; responsive pass | A2, A3, A4 | remaining features | AC-16–18, 22, 28 | Fixture folder gone |

A2–A4 may start against agreed types before their APIs exist, but complete only on real data.

## sophia-qa

| ID | Task | Depends on | Files | Acceptance | Evidence |
|---|---|---|---|---|---|
| Q1 | Test plan and acceptance cases | — | `tests/TEST-PLAN.md` | Every AC and 20 critical scenarios mapped | Plan |
| Q2 | Isolated test database and helpers | Q1, D3 | `tests`, `vitest.config.ts`, `playwright.config.ts` | Dev DB untouched | Run output |
| Q3 | Unit and API integration tests | Q2, R2 (grows with R3, R4) | `tests/unit`, `tests/integration` | Rules and endpoints | `npm run test` |
| Q4 | End-to-end workflows and responsive checks | A3, A4 | `tests/e2e` | Critical scenarios | `npm run test:e2e` |
| Q5 | Defect verification and final QA report | Q3, Q4, A5, R5 | `agency/reports` | AC-27 | `qa-report.md` |

## Critical test scenarios

1 create lead · 2 duplicate phone · 3 invalid input · 4 edit · 5 archive/restore · 6 pipeline moves · 7 persistence after refresh · 8 schedule follow-up · 9 complete follow-up · 10 schedule visit · 11 overlap rejected · 12 link property · 13 note · 14 history · 15 close deal · 16 dashboard maths · 17 CSV · 18 responsive · 19 empty states · 20 persistence after restart.

## Start immediately, in parallel

E1, D1, R1, A1, Q1. Nothing waits for everything else.
