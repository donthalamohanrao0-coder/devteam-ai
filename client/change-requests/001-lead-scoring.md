# Change Request 001: Automatic Lead Scoring

**Status: RESERVED. Do not implement until the agency owner asks for it through `/client-change`.**

This is not part of setup or of the initial `/start-agency` build.

## Client request

"Please give every lead a score from 0 to 100 so my team knows whom to call first. I want to see exactly why a lead got its score."

This is a transparent, rule-based **business prioritisation score**. It is not an AI prediction or a probability of purchase, and the interface must not suggest otherwise.

## Scoring rules

| Factor | Condition | Points |
|---|---|---|
| Purchase timeline | Within 30 days | 30 |
| | 31–90 days | 20 |
| | 91–180 days | 10 |
| | Later or unknown | 0 |
| Budget readiness | A valid maximum budget is provided | 15 |
| | **Plus:** a linked property that is Available fits the budget (price ≤ maximum budget) | +10 |
| Engagement | A relevant completed customer interaction in the last 7 days | 20 |
| | Most recent relevant completed interaction 8–30 days ago | 10 |
| | Otherwise | 0 |
| Site visits | At least one completed site visit | 25 |
| | Otherwise, at least one upcoming scheduled visit | 10 |
| | Otherwise | 0 |

Maximum: 100.

**Categories:** Hot 70–100 · Warm 40–69 · Cold 0–39.

**Relevant completed interaction:** a completed follow-up of type Phone call, WhatsApp, Email or Meeting, or a completed site visit. General reminders, notes and record edits do not count. "Days ago" is counted in IST calendar days.

## Requirements

- Score in the leads table, with category badges
- Scoring breakdown, shown in customer details
- Filter by temperature; sort by score
- Score on pipeline cards
- Scores update when relevant information changes
- Scores account for the passage of time (engagement ages; scheduled visits pass)
- Lead temperature distribution on the dashboard
- Tests for every score boundary
- Archived and closed leads are excluded from active scoring analytics

## Expected collaboration

| Teammate | Responsibility |
|---|---|
| david-database | Decide whether a schema change is needed (compute-on-read vs. stored) |
| ryan-backend | Scoring service and API behaviour, including sort and filter with pagination |
| alex-frontend | Score display, filters, sorting |
| emma-design | Score indicator and category badges |
| sophia-qa | Rules, boundaries and regression tests |

## Acceptance checks

- Boundary totals 39/40 and 69/70 classify correctly (for example by testing the classifier directly).
- Interaction ages of 7, 8, 30 and 31 days score 20, 10, 10 and 0.
- Removing the linked available property removes exactly 10 points.
- A lead with a completed and an upcoming visit gets 25, not 35.
- Sorting by score is correct across pages, not only within a page.
