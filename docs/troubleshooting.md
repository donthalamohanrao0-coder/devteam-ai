# Troubleshooting

| Problem | Check / fix |
|---|---|
| Agent Teams unavailable | Interactive `claude` in a terminal (not `-p`, not the editor chat panel); feature flag set; `claude --version`; `claude update` |
| Environment variable not loaded | Settings `env` applies to new sessions. Quit and restart. `echo $CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS` inside a session |
| Unsupported version | `claude update`, then re-check the official agent-teams page |
| Project settings ignored | Start `claude` from the project root; accept workspace trust; validate with `node -e 'JSON.parse(require("fs").readFileSync(".claude/settings.json"))'`; `/status` shows setting sources |
| No task list / `TaskCreate` missing | Both `CLAUDE_CODE_ENABLE_TODO_TOOLS=1` and `CLAUDE_CODE_ENABLE_TASKS=1` (in project settings), then restart. Seeing only `TodoWrite` means the second is not applied |
| Lead starts ordinary subagents | Stop. Confirm the flag, and that spawns use a `name` |
| Skills not appearing | Files are `.claude/skills/<name>/SKILL.md`; restart the session; they only run when you type them |
| Pixel Agents not detecting teammates | Third-party: update it, run Claude in the editor's integrated terminal, check its own documentation. The team works without it |
| Teammates waiting for permission | Answer the prompt in the lead session, or view that teammate |
| File ownership collision | Stop one side; the owner reapplies; check `file-ownership.md` |
| Database connection errors | `.env` present; `DATABASE_URL="file:./prisma/dev.db"`; migration applied |
| Prisma client missing | `npm run db:generate` (output in `src/generated/prisma`) |
| `better-sqlite3` native error | Node version changed: `npm rebuild better-sqlite3` |
| Port in use | Next picks the next free port, or `npm run dev -- --port 3001`. `lsof -nP -iTCP:3000` shows the holder |
| "Another next dev server is running" | Stop the demo server before `npm run test:e2e` |
| E2E cannot find Chrome | Install Chrome, or `npx playwright install chromium` and `PW_CHANNEL=chromium npm run test:e2e` |
| `ENOSPC` / no space | `df -h .`; free disk space. `npm cache clean --force` empties npm's cache (it is re-downloaded when needed) |
| npm "Cannot read properties of null (reading 'edgesOut')" | npm resolver bug seen during setup; retry with `--prefer-online`, keep the pinned version ranges |
| Task status not updated | Ask the teammate to check and update; verify the work before marking it |
| Teammate stopped | Message it, or ask the lead to spawn a replacement |
| Interrupted session | See the recovery section of the Agent Teams guide |
| Token or usage limits | Wait for reset; continue with fewer teammates; keep messages short |

## Dependency audit
At setup, `npm audit` reported 4 high advisories inside the Prisma CLI's own dependencies (`effect`, `mysql2`). This project does not use MySQL and runs locally. The only automatic fix is a breaking Prisma major upgrade, so it was not applied.
