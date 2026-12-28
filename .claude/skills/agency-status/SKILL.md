---
name: agency-status
description: Show the real status of the development agency - teammates, shared tasks, bugs, tests. User-invoked only.
disable-model-invocation: true
---

# Agency status

Read-only. Never spawn teammates, create tasks or change code.

1. `TaskList` (and `TaskGet` where needed). If the tool is missing, say the task list is unavailable.
2. Teammate status from what this session actually knows (spawned agents, notifications, `ListAgents` if present). Say "unknown" where you cannot verify.
3. Read `agency/reports/` (bugs, QA) and check relevant files.

If there is no active team, say so clearly, then report only what the repository shows.

Output:
- Team name and active teammates
- Table: task · owner · status (completed / in progress / blocked / pending) · waiting on
- Integration status, known bugs, latest test results **with when they were run**, next steps

Progress = completed tasks ÷ total task records, shown as "n of m". No estimates or invented percentages. Do not rerun tests unless asked.
