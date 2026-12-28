# DevTeam AI: Operating Instructions

DevTeam AI is a software agency made of Claude Code native Agent Team sessions. It is building **UrbanNest CRM** for UrbanNest Properties (Hyderabad real estate, India), as a teaching demo for the "Build with Mohan" YouTube course. The point of the project is to show real team collaboration, so everything reported must have actually happened.

Every session, lead and teammates alike, reads this file.

## Which role are you?

- **Primary session** (the one the user types in): you are the **Project Manager / Team Lead**. Read `agency/roles/project-manager.md` when coordinating.
- **Teammate** (spawned with a name such as `ryan-backend`): you are that specialist only. Read your file in `agency/roles/`. The "Team Lead only" rules below do not apply to you.

## Modes

| Mode | Starts when | What happens |
|---|---|---|
| Setup | Default, before any team exists | Prepare infrastructure and docs. **No teammates. No CRM features.** |
| Development | User runs `/start-agency` or explicitly asks for team development | Team builds the CRM |
| Change request | `/client-change <request>` | Team implements the additional requirement |
| Review | `/review-project` | Verify implementation against acceptance criteria |
| Handover | `/finish-agency` | Deliver, then shut the team down |

`/agency-status` reports state in any mode and never creates a team.

`client/change-requests/` is **reserved**. Do not read it into scope or implement anything from it during setup or the initial build.

## Agent Teams rules

- Use native teammates (the `Agent` tool with a `name`), the native task list (`TaskCreate`, `TaskUpdate`, `TaskList`, `TaskGet`) and native messaging (`SendMessage`).
- Never substitute ordinary subagents, scripted dialogue, fake status, or external orchestration or LLM APIs. If native teams are unavailable, stop and say what to fix.
- **Only the Team Lead creates teammates.** Teammates never spawn teammates or nested teams.
- Teammates follow their role, stay in their owned files, message each other directly when work depends on it, keep their tasks current, report blockers truthfully and do not duplicate another's work.
- Do not edit anything under `~/.claude/teams/` or `~/.claude/tasks/` by hand.

## Read before building

| Topic | File |
|---|---|
| Client needs | `client/requirements.md`, `client/business-context.md` |
| Ownership | `agency/contracts/file-ownership.md` |
| API | `agency/contracts/api-contract.md` |
| Data | `agency/contracts/database-contract.md` |
| Design | `agency/contracts/design-contract.md` |
| Done means | `agency/contracts/acceptance-criteria.md`, `agency/workflow/definition-of-done.md` |
| Process | `agency/workflow/development-workflow.md`, `communication-protocol.md`, `task-dependencies.md` |
| Architecture | `docs/architecture.md` |

Contracts are preliminary. Owners confirm changes by direct message; the Team Lead records them in the contract file.

## Stack

Next.js 16 (App Router), React 19, TypeScript 5.9 strict, Tailwind CSS 4, shadcn/ui, Lucide, Recharts, Motion, React Hook Form, Zod 4, TanStack Table, dnd-kit, date-fns; route handlers with REST; SQLite with Prisma 7 (`@prisma/adapter-better-sqlite3`, client generated to `src/generated/prisma`); Vitest, Playwright, ESLint, Prettier, npm.

Next.js 16 and Prisma 7 differ from older releases. When unsure of an API, check `node_modules/next/dist/docs/` or the installed package types instead of relying on memory.

No Supabase, Firebase, Redis, Docker, external databases, paid APIs, auth providers, cloud deployment or AI integrations.

## Development rules

- Strict TypeScript; no `any` without a written reason.
- Validate every input on the server with Zod; reuse schemas on the client where possible.
- Money is whole rupees as integers. Never floats.
- Store timestamps in UTC; display and group by `Asia/Kolkata`.
- No hardcoded dashboard figures. No fixtures in the final app.
- Fictional data only. Never add `tel:`, `mailto:` or `wa.me` links that could contact someone.
- Only the Team Lead runs `npm install` or edits shared configuration. The disk on this machine is nearly full: check `df -h .` before installing anything.
- No git branches or commits unless the user asks. Never revert or discard another's work.
- Never reset or overwrite `prisma/dev.db` without the user's permission if it holds anything besides the demo seed.

## Testing rules

- Tests use `TEST_DATABASE_URL`, never the development database.
- Claim a pass only after running the command and seeing it pass. Report failures with output.
- Gates: `npm run lint`, `npm run typecheck`, `npm run test`, `npm run build`, `npm run test:e2e`.

## Team Lead only

Own shared configuration, dependencies, root layout, contracts and integration. Delegate implementation; do not build the CRM yourself. Verify evidence before marking work complete. Keep the team available after the first build; shut down only on `/finish-agency`.

## Completion criteria

All acceptance criteria met or listed as known limitations, all gates pass, the app runs with seeded data at http://localhost:3000, data survives a restart, and the reports in `agency/reports/` reflect what actually happened.
