# QA Report: UrbanNest CRM

Author: sophia-qa. Run date: 26 December 2026 (IST), on the frozen code that includes the BUG-003 fix.

## Result

All five gates and the restart check passed. Three defects were found, fixed and retested. Some items were not tested; they are listed below.

## Gates (final run)

| Command | Started | Exit | Output |
|---|---|---|---|
| `npm run lint` | 22:02:27 | 0 | no findings |
| `npm run typecheck` | 22:02:30 | 0 | route types generated, `tsc --noEmit` clean |
| `npm run test` | 22:02:31 | 0 | 10 test files passed, 142 of 142 tests |
| `npm run build` | 22:02:34 | 0 | production build completed |
| `npm run test:e2e` | 22:02:37 | 0 | 26 of 26 passed (44.5s), installed Chrome, port 3100 |
| `sh tests/helpers/restart-check.sh` | 22:03:22 | 0 | "leads found after restart: 1" |

`npm run test` prints a Vite warning that `vitest.config.ts` imports `./tests/helpers/test-db` without a file extension. It does not affect the results.

Tests use `prisma/test.db` and `prisma/e2e-test.db`, rebuilt from the migrations. `prisma/dev.db` kept its earlier modification time (21:32) through the final run.

## Earlier runs that did not pass

- First full gate run (21:58): e2e 24 passed, 1 failed. The keyboard follow-up test looked for the new record on page 1 of a paginated list. The test was wrong, not the app; it now reads the saved record. The rerun passed 25 of 25.
- A new column-sorting test then failed and reproduced BUG-003.

## Acceptance criteria

"Met" means the named tests passed in the final run.

| AC | Status | Evidence |
|---|---|---|
| 01 | Met | `leads.test.ts`, `workflows.spec.ts` |
| 02 | Met | `validation.test.ts`, `leads.test.ts` (formats, archived, edit), `workflows.spec.ts` |
| 03 | Met | `validation.test.ts`, `leads.test.ts`, `workflows.spec.ts` |
| 04 | Met | `leads.test.ts`, `workflows.spec.ts` |
| 05 | Met | `leads.test.ts`, `workflows.spec.ts` |
| 06 | Met, with a limit | Combined search, filters, sort and paging tested at the API (`leads.test.ts`); sortable headers in the browser. Combined filtering and paging were not clicked through in the browser. No sorting by stage |
| 07 | Met | `workflows.spec.ts` (drag and keyboard menu) |
| 08 | Met | `workflows.spec.ts` |
| 09 | Met | `leads.test.ts`, `workflows.spec.ts` (won), `admin.spec.ts` (lost) |
| 10 | Met, with a limit | `admin.test.ts`, `admin.spec.ts` (add, search, grid, list). Edit and archive tested at the API only. Properties cannot be unarchived |
| 11 | Met | `leads.test.ts` (link and unlink), `workflows.spec.ts` (link) |
| 12 | Met | `schedule.test.ts` (views at IST boundaries), `workflows.spec.ts`, `admin.spec.ts` |
| 13 | Met, with a limit | `schedule.test.ts`, `workflows.spec.ts`, `admin.spec.ts`. Calendar contents were checked for layout only, not for correct day placement |
| 14 | Met | `dates.test.ts`, `schedule.test.ts`, `workflows.spec.ts` |
| 15 | Met | `leads.test.ts`, `schedule.test.ts`, `workflows.spec.ts` |
| 16 | Met | `admin.test.ts`, `dashboard.test.ts` (statistics), `admin.spec.ts` |
| 17 | Met | `dashboard.test.ts`, `workflows.spec.ts` (all seven download) |
| 18 | Met | `admin.test.ts`, `admin.spec.ts` |
| 19 | Met | `dashboard.test.ts` (hand-calculated data, including sums above 2,147,483,647) |
| 20 | Met | `dates.test.ts`, `dashboard.test.ts`, `schedule.test.ts` |
| 21 | Met | `csv.test.ts`, `leads.test.ts`, `workflows.spec.ts` |
| 22 | Met | `states.spec.ts` (nine routes at four widths), `visual-review.md`; VR-1 to VR-6 checked in screenshots |
| 23 | Partly verified | Empty database (`zz-empty.spec.ts`), no-match searches, and error with retry on the Leads list. Loading states and other pages' error states were not tested |
| 24 | Met, with a limit | Keyboard-only add lead and schedule follow-up, stage menu, dialog focus (`keyboard.spec.ts`, `workflows.spec.ts`, `states.spec.ts`). Site visit and property forms were not done keyboard-only. No screen reader testing |
| 25 | Met | `restart-check.sh` (development server) |
| 26 | Met | `seed.test.ts` |
| 27 | Met | Gate table above |
| 28 | Met | No fixtures folder, fixture names, `console.log` or contact links found in `src` by search; dashboard shows zero or "—" on an empty database |

## Critical scenarios

All 20 in `task-dependencies.md` have at least one passing test. The mapping is in `tests/TEST-PLAN.md`.

## Defects

Details are in `bugs.md`.

| ID | Severity | Summary | Owner | Status |
|---|---|---|---|---|
| BUG-001 | Medium | Reports counted archived leads' pending work | ryan-backend | Closed |
| BUG-002 | Low | Team names centred when wrapped | alex-frontend | Closed |
| BUG-003 | High | Sorting Leads by Stage broke the list | alex-frontend | Closed |

## Known limitations

- Leads cannot be sorted by stage.
- A hand-typed `/leads?sort=stage` URL still shows the 400 error state.
- Unmatched `/api` URLs and unsupported methods return Next.js's default 404 or 405, not the API error envelope (reported by ryan-backend, not retested by QA).
- Archived properties cannot be restored.
- By design: conversion counts include archived leads; follow-ups and visits can be dated in the past; pending items of archived leads are hidden but their visit slots stay blocked.

## Not tested

- From the visual review's "Not covered" list: screen reader testing, 200% zoom and reduced motion remain untested. Its other items are partly covered here: drag and drop, and the property, follow-up and visit forms, by e2e tests; error states on the Leads list only; loading states not at all.
- Production build: a smoke check with `next start` (nine pages and four API calls returned 200, each in under 20 ms of server time; dashboard rendered without console errors at 390 and 1024px) ran before the BUG-003 fix and was not repeated. The e2e suite runs against `next dev`.
- Performance in the browser (the under-1-second target) was not measured; only server response time above.
- Browsers other than Chrome.

## Note for the lead

- `next start` also listens on the machine's network address, and the app has no login. Use it only on a trusted network.
- `README.md` still says the CRM is not implemented.
