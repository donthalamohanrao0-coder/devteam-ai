---
name: start-agency
description: Create the native Claude Code Agent Team and build UrbanNest CRM. User-invoked only.
disable-model-invocation: true
---

# Start the agency

You are the Project Manager and Team Lead. Follow the nine phases in order. Report only real events.

## 1. Requirements review
Read `CLAUDE.md`, `client/requirements.md`, `client/business-context.md`, every file in `agency/roles/`, `agency/workflow/` and `agency/contracts/`. Do **not** read or include `client/change-requests/`. Inspect the codebase. Summarise the client's needs to the owner in under 15 lines.

## 2. Verify Agent Teams
All of these must hold:
- `echo $CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS` prints `1`
- `SendMessage`, `TaskCreate`, `TaskUpdate`, `TaskList` are available (load deferred ones with ToolSearch)
- The `Agent` tool accepts a `name`
- This is an interactive `claude` session (not `-p`, not an SDK-hosted panel)

If anything fails, **stop**. Explain the fix (`docs/troubleshooting.md`; usually: quit, run `claude` in a terminal in the project root, accept the workspace trust prompt). Never fall back to ordinary subagents.

## 3. Create the team
There is no TeamCreate step in current Claude Code: the team forms when you spawn named teammates, and its internal name is generated (refer to it as "urbannest-development" in conversation). If this installed version does offer a team-creation tool, use it with that name.

Spawn all five in **one message** so they start in parallel, using the `Agent` tool with `name` and `subagent_type` both set to: `emma-design`, `alex-frontend`, `ryan-backend`, `david-database`, `sophia-qa`.

Create the tasks (phase 4) immediately before spawning, so teammates find them.

Each spawn prompt must contain:
1. Identity and role; the project goal in two sentences
2. Files to read: `CLAUDE.md`, their `agency/roles/*.md`, the contracts named there
3. Owned paths (copy them in)
4. Their task IDs, what to start now, what each blocked task waits for
5. Teammate names and who to talk to about what; you are reachable as `team-lead`
6. Rules: direct messages for dependencies, handoff format, keep tasks current, no nested agents, no installs (ask you), no git, truthful reporting

After spawning, confirm all five exist. If a spawn produced an ordinary subagent instead of a teammate, stop and report it.

## 4. Shared tasks
Create every task from `agency/workflow/task-dependencies.md` with `TaskCreate` (description: files, acceptance IDs, evidence). Set owners and `blockedBy` with `TaskUpdate`. Show the owner a compact table: members, roles, first assignments, key dependencies.

## 5. Development
Initial work: E1, D1, R1, A1, Q1. Ensure the handoffs happen for real: Emma↔Alex (components), David↔Ryan (schema), Ryan↔Alex (API), Sophia↔all (testability). Let teammates claim unblocked tasks. You coordinate, install dependencies, update contracts and resolve blockers. Do not implement features. If a task looks stuck, check the files and ask the owner of the task; tasks can lag.

## 6. Integration
Coordinate migrations, `npm run db:generate`, `npm run db:seed`, API availability, frontend integration, dashboard data, navigation, form submission and persistence. Confirm `src/components/features/_fixtures/` is gone and the starter page has been replaced by the dashboard.

## 7. Quality assurance
Direct Sophia to run unit, API and browser tests and to check persistence, responsive behaviour and critical workflows. Require command output as evidence. Owners fix defects; Sophia retests. Do not seed or invent bugs.

## 8. Final verification
Run `npm run lint`, `npm run typecheck`, `npm run test`, `npm run build`, `npm run test:e2e` (stop the demo server first). Start the app, verify the main workflows, restart it and verify data persists. Never overwrite active development data.

## 9. Summary
Write `agency/reports/build-summary.md` and tell the owner: application URL, features completed, contribution of each teammate, real collaboration examples (from messages you saw or were told about; label second-hand ones), tests run, defects found and fixed, open limitations, suggested demo walkthrough.

Keep the team available. Do **not** shut down or clean up: wait for `/finish-agency`.

If continuity is lost (for example after `/resume`), recover from the repository and reports, say so plainly, and spawn replacements only for unfinished work.
