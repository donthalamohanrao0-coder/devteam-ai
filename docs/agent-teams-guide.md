# Agent Teams Guide

Agent Teams is an **experimental** Claude Code feature: one lead session coordinates several teammate sessions that share a task list and message each other. Behaviour changes between versions; check https://code.claude.com/docs/en/agent-teams.

## How it works now
- **No explicit "create team" step.** With the feature enabled, the team forms when the lead spawns an agent with a `name`. Older material that mentions `TeamCreate` / `TeamDelete` is out of date for 2.1.355.
- One team per session; the internal name is generated (`session-…`). "urbannest-development" is our label for it.
- A teammate can be based on a definition in `.claude/agents/`. A definition file alone starts nothing.

## Team Lead
Plans, spawns, creates and assigns tasks, coordinates, integrates, verifies, shuts down. The lead is fixed for the life of the team.

## Teammates
Each has its **own context window**. It loads `CLAUDE.md`, project settings and its spawn prompt, but not the lead's conversation. That is why spawn prompts must be complete.

## Shared task list and dependencies
Tasks are pending, in progress or completed. A task blocked by another unblocks automatically when that one completes. Teammates can be assigned tasks or claim unblocked ones. Status can lag; the lead may need to nudge.

## Direct communication
`SendMessage` goes teammate to teammate without passing through the lead. Messages arrive automatically.

## Context isolation and file ownership
Separate contexts share one filesystem. Two teammates editing one file overwrite each other, so every path has one owner (`agency/contracts/file-ownership.md`).

## Tokens
Each teammate is a full session. Cost grows with team size and with chatter. Use a team when work is parallel and the parts need to talk.

## Limitations
- In-process teammates are not restored by `/resume`
- No nested teams; one team per session
- Permission mode is inherited from the lead at spawn; prompts surface in the lead session
- Shutdown can be slow; task status can lag
- Split panes need tmux or iTerm2 (not used here)
- Requires an interactive session

## Recovering an interrupted session
Start `claude`, then ask the lead to read the repository and `agency/reports/`, say what is finished, and spawn replacements for unfinished work only. Old teammates are gone; do not address them as if they were running.

## Subagents vs Agent Teams

| | Subagents | Agent Teams |
|---|---|---|
| Context | own | own |
| Reporting | back to the caller | teammates message each other |
| Coordination | caller manages | shared task list, self-claim |
| User interaction | through caller | can open and message a teammate |
| Best for | focused lookups, contained jobs | collaboration with dependencies |
| Cost | lower | higher |
