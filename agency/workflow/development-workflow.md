# Development Workflow

| Phase | Lead | Team | Exit condition |
|---|---|---|---|
| 1. Requirements | Read docs, inspect code, summarise to the owner | | Summary given |
| 2. Verify teams | Check named spawning, `SendMessage`, task tools | | All present, else stop |
| 3. Create team | Spawn five teammates | Read role and contracts | All spawned |
| 4. Shared tasks | Create tasks, owners, dependencies | Claim assigned work | Task list matches the plan |
| 5. Parallel build | Coordinate, install dependencies on request | Build, hand off directly | Module tasks complete |
| 6. Integration | Migrations, generate, seed, navigation, remove fixtures | Fix integration issues | App works end to end |
| 7. QA | Direct Sophia | Fix, retest | No open Critical/High defects, or each listed |
| 8. Verification | Run all gates, start the app | | Real output recorded |
| 9. Summary | Report to owner; stay available | Final notes | Owner informed |

## Working rhythm

- Publish interfaces early (schema, API shapes, component props) so others are not waiting.
- Alex starts with pages and layout against agreed types; temporary fixtures live only in `src/components/features/_fixtures/` and are deleted before integration completes.
- Sophia writes the test plan first and tests each module as it lands.
- While blocked, do independent work.
- Do not run a second `next dev` in the same folder (they share `.next`). The Lead owns the demo server on port 3000; Sophia's E2E run starts its own on 3100, so ask the Lead to stop the demo server first.

## Interrupted session

In-process teammates do not survive `/resume`. Read the repository, `agency/reports/` and the task list, tell the owner what was lost, and spawn replacements for unfinished work only. Never describe old teammates as still active.
