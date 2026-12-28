# Acceptance Criteria

Each item needs evidence (a test name, command output or screenshot). Unmet items are listed as limitations, never hidden.

| ID | Criterion | Module |
|---|---|---|
| AC-01 | A valid lead can be created and appears in the list | M2 |
| AC-02 | A duplicate phone in any format is rejected and the existing lead is offered | M2 |
| AC-03 | Invalid phone, email, budget range and missing fields are rejected on client and server | M2 |
| AC-04 | A lead can be edited | M2 |
| AC-05 | A lead can be archived and restored; archived leads are hidden by default | M2 |
| AC-06 | Search, filters, sort and pagination work together | M2 |
| AC-07 | A lead can move through stages by drag and by keyboard menu | M3 |
| AC-08 | Stage changes persist after refresh | M3 |
| AC-09 | Closed Won needs value and date; Closed Lost needs a reason | M3 |
| AC-10 | Properties can be added, edited, viewed, archived, searched, filtered; grid and list | M4 |
| AC-11 | A property can be linked to a lead and unlinked | M4 |
| AC-12 | A follow-up can be scheduled, edited, completed, rescheduled, cancelled; all four views are correct | M5 |
| AC-13 | A site visit can be scheduled, rescheduled, completed with feedback, cancelled; calendar and list | M6 |
| AC-14 | Overlapping visits for one salesperson are rejected; back-to-back is allowed | M6 |
| AC-15 | Notes and all listed events appear in the customer timeline | M7 |
| AC-16 | Salespeople can be added, edited, deactivated; stats are correct | M8 |
| AC-17 | All seven reports respect the date range and export CSV | M9 |
| AC-18 | Settings and lead sources persist | M10 |
| AC-19 | Every dashboard figure matches a direct calculation from test data | M1 |
| AC-20 | All date filters use IST day boundaries (tested around midnight IST) | M1 |
| AC-21 | CSV export is correct and formula-safe | M2, M9 |
| AC-22 | Layout works at 1440, 1024, 768 and 390px | all |
| AC-23 | Loading, empty and error states exist | all |
| AC-24 | Keyboard use and visible focus on the main workflows | all |
| AC-25 | Data persists after a server restart | all |
| AC-26 | Seed meets the minimum counts and refuses to overwrite existing data | data |
| AC-27 | lint, typecheck, test, build and test:e2e pass | all |
| AC-28 | No hardcoded figures or leftover fixtures | all |
