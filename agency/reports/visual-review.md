# Visual and Responsive Review

Reviewer: emma-design. Date: 26 Dec 2026. Task E5 (AC-22, AC-24).

## Method

`next dev` on port 3000 against a throwaway copy of the demo database (deleted afterwards), driven by Playwright with installed Google Chrome. All nine routes at 1440, 1024, 768 and 390px: screenshots, page overflow, console errors, page headings, text under 12px, unnamed controls. Text contrast was computed at 1440px on the nine routes' initial view. Dialogs, drawer, stage menu, chart table, confirm dialog, toast, sidebar toggle and mobile navigation were exercised. Screenshots were temporary and are not kept in the repository.

## Results

| Check | Result |
|---|---|
| Horizontal page overflow, 9 routes x 4 widths | None, including `/site-visits` at 768px |
| Console errors and warnings during page loads | None |
| One `h1` per route | Yes |
| Text below 12px; unnamed buttons, links or fields | None found |
| Text contrast below 4.5:1 (1440px, initial views) | None found |
| Add lead: first field focused; errors listed and linked; Escape closes and restores focus | Pass |
| Stage menu by keyboard: opens, arrows move, Escape returns focus | Pass |
| Skip link is the first Tab stop | Pass |
| Lead drawer keeps Tab off the page behind it | Pass (focus passes through the browser document once per cycle, as native modals do) |
| Sidebar toggle at 768px; mobile drawer closes after navigation | Pass |
| Toast on saving settings | Pass |

## Fixed during review (emma-design files)

| Item | Fix |
|---|---|
| Calendar event titles unreadable from 768 to 1023px | Time and title stack (`month-calendar.tsx`); rechecked at 768px |
| Search icon on price and location filters | `SearchInput` gained `icon={false}`; callers still need to pass it |

## Findings (owner: alex-frontend): all fixed and rechecked

| ID | Severity | Finding | Suggested fix |
|---|---|---|---|
| VR-1 | Medium | Dashboard, 390px: names on the salesperson performance x-axis overlap | Horizontal bars, or scroll the chart, on narrow screens |
| VR-2 | Low | Dashboard, 1024px: "Overdue follow-ups" tile sits alone in a row; property type chart leaves half a row empty | Two or five tile columns; let the last chart span the row |
| VR-3 | Low | Follow-ups: a solid primary "Complete" button on every row competes with "Schedule follow-up" | `variant="secondary"` for row actions |
| VR-4 | Low | Phone numbers show as `+916000001117` | Display as `+91 60000 01117` |
| VR-5 | Low | Properties: price and location filters still show a search icon | Pass `icon={false}` |
| VR-6 | Low | Team, 390px: names and job titles wrap onto four lines | `whitespace-nowrap` on the name column |

## Recheck (26 Dec 2026)

Same method: nine routes at four widths, no horizontal overflow and no console errors.

| ID | Status | Evidence |
|---|---|---|
| VR-1 | Closed | Horizontal bars; names readable at 390, 768 and 1024px |
| VR-2 | Closed | Five tile columns at 1024px, two at 768px; property type chart spans the row |
| VR-3 | Closed | Row "Complete" buttons are secondary at all widths |
| VR-4 | Closed | Leads list and lead drawer show `+91 60000 0NNNN`. The Settings phone input keeps the stored form |
| VR-5 | Closed | Location and price filters have no search icon |
| VR-6 | Closed | Name column does not wrap; checked visually at 390px |

## Not covered

Screen reader testing, 200% zoom, reduced motion, forced loading and error states, drag and drop, property, follow-up and visit forms, and a production build.
