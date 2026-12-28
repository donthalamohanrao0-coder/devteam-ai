# UrbanNest CRM: Test Plan

Owner: sophia-qa. This is a plan, not a result. Results are recorded only in `agency/reports/qa-report.md` after the command has been run.

## Levels

| Level | Location | Runs with | What it covers |
|---|---|---|---|
| Unit (U) | `tests/unit` | `npm run test` | Phone normalisation, Zod rules, IST ranges, money and CSV helpers |
| Integration (I) | `tests/integration` | `npm run test` | Route handlers called directly with `Request` objects against a real SQLite test database |
| End to end (E) | `tests/e2e` | `npm run test:e2e` | Installed Chrome against `next dev` on port 3100 with a disposable database |
| Manual (M) | QA report | by hand | Visual, focus and contrast checks that automation cannot judge |

## Isolation

- Vitest and Playwright set `DATABASE_URL` from `TEST_DATABASE_URL` for the test process and the web server.
- A guard helper refuses to continue unless the resolved path is under `prisma/`, ends in a test file name and is not `dev.db`. It runs before any create, migrate or delete.
- The test database is built from `prisma/migrations`. `prisma/dev.db` is never opened for writing.
- Each integration file starts from an empty database. E2E uses its own file, recreated per run.
- E2E needs the demo server on :3000 stopped (shared `.next`); ask team-lead first.

## Acceptance criteria

| AC | Cases | Level |
|---|---|---|
| 01 | POST valid lead returns 201 with code, stage NEW, +91 phone; appears in list; UI form create | I, E |
| 02 | Same number as `60000 00001`, `+91-60000-00001`, `091...` variants; edit into a duplicate; duplicate of an archived lead reports `archived: true`; UI offers open or restore | U, I, E |
| 03 | Bad phones (5-leading, 9 and 11 digits, letters), bad email, min > max, each missing required field, unknown body key; `fields` map; inline errors in UI | U, I, E |
| 04 | PATCH partial fields; empty optional becomes null; UI edit | I, E |
| 05 | Archive hides from list; `archived=true` and `all`; restore | I, E |
| 06 | `q` + stage + source + salesperson + sort + page together; meta totals; disallowed sort field rejected | I, E |
| 07 | Drag a card; "Move to stage" menu using keyboard only | E |
| 08 | Reload after move | E |
| 09 | Won without value, value 0, future date; Lost without or blank reason; reopen clears fields and keeps history | U, I, E |
| 10 | Property create, edit, view, archive, search, filters; plot without bedrooms; remote image URL rejected; grid and list | I, E |
| 11 | Link, duplicate link, unlink; interested leads on property | I, E |
| 12 | Schedule, edit, complete, reschedule, cancel; completing a cancelled one is INVALID_STATE; today, upcoming, overdue, completed membership at boundaries | I, E |
| 13 | Schedule, reschedule, complete with feedback, cancel; calendar and list | I, E |
| 14 | Partial, contained, containing and identical overlaps rejected; back to back both sides allowed; cancelled visit frees slot; reschedule excludes itself; other salesperson unaffected; inactive salesperson (BR-12); archived, Sold or Inactive property (BR-15); auto stage move (BR-13) | I, E |
| 15 | Every activity type appears once after its action | I, E |
| 16 | Team create, edit, deactivate; assignment to inactive rejected; stats against hand-counted data | I, E |
| 17 | All seven report types: rows against hand-counted data, range inclusion and exclusion, CSV export | I, E |
| 18 | Settings and lead sources patch then re-read; reload in UI | I, E |
| 19 | Small known dataset; each of the ten metrics and each chart total compared with expected values, including archived won deal and sums above 2,147,483,647 | I, E |
| 20 | Records at 18:29:59Z and 18:30:00Z around IST midnight and month end, for today, 7d, 30d, month, custom | U, I |
| 21 | BOM, header, IST dates, integer rupees, quoting of commas, quotes and newlines, `'` prefix for `= + - @` tab CR | U, I |
| 22 | No horizontal page scroll and key actions reachable at 1440, 1024, 768, 390; screenshots reviewed | E, M |
| 23 | Empty database shows empty states; forced API failure shows error and retry; loading skeleton with delayed response | E |
| 24 | Keyboard-only add lead, move stage, schedule follow-up; dialog focus trap and restore | E, M |
| 25 | Write records, stop the server, start it again, read them back | I, M |
| 26 | Seed an empty test database, count rows against minimums, check no overlapping visits; second run refuses | I |
| 27 | Run all five gates | M |
| 28 | Search `src` for fixtures and literal dashboard figures; dashboard of an empty database is all zero or "—" | M, I, E |

## Critical scenarios

| # | Scenario | Covered by | AC |
|---|---|---|---|
| 1 | Create lead | I leads, E lead workflow | 01 |
| 2 | Duplicate phone | U phone, I leads, E lead workflow | 02 |
| 3 | Invalid input | U validation, I leads, E validation | 03 |
| 4 | Edit | I leads, E lead workflow | 04 |
| 5 | Archive and restore | I leads, E lead workflow | 05 |
| 6 | Pipeline moves | I stage, E pipeline | 07, 09 |
| 7 | Persistence after refresh | E pipeline | 08 |
| 8 | Schedule follow-up | I follow-ups, E follow-up | 12 |
| 9 | Complete follow-up | I follow-ups, E follow-up | 12 |
| 10 | Schedule visit | I visits, E visit | 13 |
| 11 | Overlap rejected | I visits, E visit | 14 |
| 12 | Link property | I properties, E lead workflow | 11 |
| 13 | Note | I leads, E lead workflow | 15 |
| 14 | History | I activities, E lead workflow | 15 |
| 15 | Close deal | I stage, E pipeline | 09 |
| 16 | Dashboard maths | I dashboard | 19, 20 |
| 17 | CSV | U csv, I export, E download | 17, 21 |
| 18 | Responsive | E responsive | 22 |
| 19 | Empty states | E empty | 23 |
| 20 | Persistence after restart | I restart, M | 25 |

## Testability needs from the team

- Route handlers import cleanly in Vitest (no work at import time that needs a running Next server).
- `src/server/db.ts` takes its path from `DATABASE_URL`.
- Every input has a visible label; dialogs have a title; buttons have accessible names.
- Pipeline columns are named regions (accessible name = stage label); each card's menu button names the customer.

## Defects

Logged in `agency/reports/bugs.md` in the protocol format, sent to the file owner, retested before closing.
