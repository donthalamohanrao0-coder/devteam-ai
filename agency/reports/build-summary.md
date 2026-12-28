# Build Summary: UrbanNest CRM

Author: Team Lead. Date: 26 December 2026.

**Application:** http://localhost:3000 (listens on this machine only; there is no login).

## Completed
All ten modules: dashboard, leads, pipeline, properties, follow-ups, site visits, customer history, team, reports, settings. All 25 tasks are completed. Demo data: 120 leads, 24 properties, 8 salespeople, follow-ups, visits, notes and history.

## Verification (run by the Team Lead on the final code)
| Check | Result |
|---|---|
| `npm run lint`, `npm run typecheck` | pass |
| `npm run test` | 142 of 142 |
| `npm run build` | pass |
| `npm run test:e2e` | 26 of 26 |
| Production server, copy of the demo data | nine pages loaded; create lead, duplicate rejected, follow-up, visit, overlap rejected, close won, dashboard updated, CSV export; record present after restart |

`prisma/dev.db` had the same SHA-256 before and after these checks.

Since Sophia's final run, the Team Lead changed `package.json` (`dev` and `start` bind to 127.0.0.1), `README.md` and `docs/architecture.md`. The gates above ran after the script change.

## Contributions
| Teammate | Work |
|---|---|
| emma-design | Design tokens, components, app shell, visual review (six findings) |
| david-database | Schema, migration, seed and safe reset, integrity and concurrency checks |
| ryan-backend | Types, validation, all APIs and business rules |
| alex-frontend | All pages and features, fixes from review and QA |
| sophia-qa | Test plan, unit, API and browser tests, QA report |

## Collaboration that happened
Seen by the Team Lead:
- emma-design moved the property images while david-database re-pointed the seed, leaving broken paths. The Team Lead chose one location and verified it.
- emma-design found another agent's server and checks running, left them alone and asked the Team Lead.
- sophia-qa reported BUG-003 to the Team Lead with two fix options and waited for a decision.

Second-hand (reported by a teammate):
- david-database asked ryan-backend to use the shared code counter instead of "highest plus one".
- ryan-backend corrected an assumption of alex-frontend's about note data and reported type errors in two of their files.
- alex-frontend reported a calendar overflow to emma-design, who fixed it.
- sophia-qa sent BUG-001 to ryan-backend and BUG-002 to alex-frontend.

## Defects
| ID | Severity | Summary | Status |
|---|---|---|---|
| BUG-001 | Medium | Reports counted archived leads' pending work | Closed |
| BUG-002 | Low | Team names centred when wrapped | Closed |
| BUG-003 | High | Sorting Leads by Stage broke the list | Closed |
| VR-1 to VR-6 | 1 Medium, 5 Low | Visual review findings | Fixed |

## Open limitations
- AC-23 is only partly verified: loading states and most error states are untested.
- No screen reader, 200% zoom or reduced-motion checks. Chrome only. Browser performance not measured.
- Leads cannot be sorted by stage; a hand-typed `/leads?sort=stage` URL shows an error state.
- Archived properties cannot be restored.
- Unknown `/api` URLs and unsupported methods return Next.js's default 404 or 405.
- See `qa-report.md` for the "met, with a limit" criteria (AC-06, 10, 13, 24).

## Suggested demo walkthrough
1. Dashboard: change the date range.
2. Leads: add a lead, then enter the same phone again to show the duplicate warning.
3. Open the lead: link a property, add a note, schedule a follow-up and a site visit.
4. Try a second visit at the same time for the same salesperson.
5. Pipeline: drag the card, then close it as won.
6. Show the customer timeline and the dashboard update.
7. Reports: export a CSV. Settings: add a lead source.

Demo edits change `prisma/dev.db`; after that `npm run db:reset-demo` refuses to overwrite it, by design.
