# Setup Guide

## Prerequisites
- macOS, Node.js 22.12+, npm
- Claude Code (verified during setup with 2.1.355)
- Google Chrome (for E2E tests)
- A few GB of free disk space. **Check this before recording**: `df -h .`. Free space on the setup machine swung between about 0.5 GB and 2.3 GB.

## Application
```bash
npm install
cp -n .env.example .env
npm run db:generate
npm run lint && npm run typecheck && npm run test && npm run build
npm run dev
```

## Agent Teams
1. `.claude/settings.json` already sets the three environment variables and `teammateMode`.
2. Settings `env` is read at session start: **quit any running session**.
3. Open the integrated terminal in the project root and run `claude` (interactive CLI). Do not use the editor's chat panel or `claude -p`: teammates are not spawned from non-interactive or SDK-hosted sessions.
4. Accept the workspace trust prompt, otherwise project settings may not apply.
5. Verify without creating a team: ask *"Without spawning anything, is CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS set, and do you have SendMessage, TaskCreate and TaskList?"*
6. Type `/` and check the five agency commands appear.

## Before recording
- Rehearse once on a **copy** of the folder so the real run starts clean.
- Five teammates use several times the tokens of one session; check your plan limits.
- Teammate permission prompts appear in the lead session. Expect them. To reduce interruptions, you may add specific allow rules such as `Bash(npm run *)` to your local settings. Do not bypass permissions.
- Close other servers on ports 3000 and 3100.
