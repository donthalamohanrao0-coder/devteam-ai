# Communication Protocol

Work like a real software company: talk to the person you depend on, using native `SendMessage`. Do not route everything through the Team Lead. Teammates cannot see each other's context, so a message must stand on its own.

## Expected exchanges

| From → To | About |
|---|---|
| David → Ryan | Schema handoff |
| Ryan ↔ Alex | API shape agreement, endpoint availability |
| Emma ↔ Alex | Component names and props, responsive behaviour |
| Alex → Sophia | "Ready to test" |
| Sophia → owner of the code | Defect report |
| Sophia → Lead | Regression result |
| Anyone → Lead | Unresolved blocker, dependency or contract change |

These happen only when the work requires them. Never stage a conversation.

## Handoff format

1. What is complete
2. Where the files are
3. The interface or contract available
4. What you can do next
5. Known limitations

> **david-database → ryan-backend** (format example, not a real event)
> Done: schema and first migration. Files: `prisma/schema.prisma`, `src/server/db.ts`. Use: `import { db } from "@/server/db"`; `Lead.phoneNormalized` is unique. Next: you can build lead APIs. Limits: seed not ready yet.

## Blocked

1. Name the exact blocker. 2. Message whoever can unblock it. 3. Continue other work. 4. Escalate to the Lead if still blocked.

## Bug reports

```
BUG-###  | Feature | Severity: Critical/High/Medium/Low
Steps:
Expected:
Actual:
Evidence: (test name, output, screenshot path)
Owner:
Status: Open / Fixing / Ready for retest / Closed
Retest:
```

Send to the owner of the code and log in `agency/reports/bugs.md`. The fixer replies "ready for retest"; Sophia retests and records the result.

## Noise

No "starting now" or "still working" messages; the task list shows that. No acknowledgements unless the sender needs confirmation.
