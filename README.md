# DevTeam AI · UrbanNest CRM

A teaching project for the **Build with Mohan** Claude Code course: a software "agency" of native Claude Code Agent Team teammates builds a real estate CRM for the fictional client **UrbanNest Properties**, Hyderabad.

> **Current state:** CRM built by the Agent Team, with seeded demo data. No login: a local, single-user demo. See [the build summary](agency/reports/build-summary.md).

## Educational objective
Show a team lead, independent teammates, a shared task list with dependencies, direct messaging, parallel work, handoffs, bug reports, verification, integration and client change requests.

## Agent Teams architecture

```
Agency owner (you)
      │
Primary Claude Code session: Project Manager / Team Lead ── shared task list
      ├── emma-design     UI/UX design system
      ├── alex-frontend   pages and integration
      ├── ryan-backend    APIs and business rules
      ├── david-database  schema and data
      └── sophia-qa       testing
                 (teammates message each other directly)
```

## Client and requirements
A 12-person agency losing leads across spreadsheets. Ten modules: dashboard, leads, pipeline, properties, follow-ups, site visits, customer history, team, reports, settings. See [client/requirements.md](client/requirements.md).

## Technology
Next.js 16, React 19, TypeScript (strict), Tailwind CSS 4, shadcn/ui, Recharts, TanStack Table, dnd-kit, React Hook Form, Zod, Prisma 7 + SQLite, Vitest, Playwright, ESLint.

## Install
Requires Node.js 22.12+, npm, and Google Chrome for E2E tests.

```bash
npm install
cp -n .env.example .env
npm run db:generate
npx prisma migrate deploy
npm run db:seed      # refuses a database that already has data
npm run dev          # http://localhost:3000 (this machine only)
```

## Enable Agent Teams
Already configured for this project in [.claude/settings.json](.claude/settings.json):

| Setting | Purpose |
|---|---|
| `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=1` | enables teammates |
| `CLAUDE_CODE_ENABLE_TODO_TOOLS=1` | turns task tracking on for newer models, which omit it by default |
| `CLAUDE_CODE_ENABLE_TASKS=1` | selects the shared `Task*` tools rather than the single-session `TodoWrite` |
| `teammateMode: "in-process"` | works in the VS Code integrated terminal |

Start a **new** session with `claude` in a terminal in this folder and trust the workspace. See [docs/setup-guide.md](docs/setup-guide.md).

## Claude Code skills

| Command | Does |
|---|---|
| `/start-agency` | creates the team and builds the CRM |
| `/agency-status` | real task and team status |
| `/client-change <request>` | handles a new requirement |
| `/review-project` | reviews against acceptance criteria |
| `/finish-agency` | delivers and shuts down the team |

## Working with the team
1. **Start:** `/start-agency`
2. **Monitor:** `/agency-status`, `Ctrl+T` for the task list, and the teammate panel below the prompt (arrow keys, Enter to view)
3. **Run the app:** `npm run dev`
4. **Change request (live demo):** `/client-change Add a lead scoring feature with Hot, Warm and Cold categories.`
5. **Review:** `/review-project`
6. **Finish:** `/finish-agency`

## Scripts

| Script | Does |
|---|---|
| `dev`, `build`, `start` | run the app; it listens on this machine only |
| `lint`, `typecheck`, `test`, `test:e2e` | quality gates; tests use their own databases, `test:e2e` uses installed Chrome |
| `db:generate`, `db:migrate` | Prisma client and migrations |
| `db:seed` | demo data into an empty database |
| `db:reset-demo` | re-seeds, only if the database still holds the unchanged demo data |

## Layout
`agency/` roles, contracts, workflow, reports · `client/` requirements and change requests · `docs/` guides · `.claude/` settings, skills, teammate definitions · `src/`, `prisma/`, `tests/` application.

## Guides
[Setup](docs/setup-guide.md) · [Agent Teams](docs/agent-teams-guide.md) · [Tutorial](docs/tutorial-guide.md) · [Architecture](docs/architecture.md) · [Troubleshooting](docs/troubleshooting.md)
