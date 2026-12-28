---
name: client-change
description: Implement a new client requirement with the Agent Team after development has started. User-invoked only.
disable-model-invocation: true
argument-hint: <description of the change>
---

# Client change request

Request: $ARGUMENTS

If the request is empty, ask what the client wants.

1. **Understand** it. Check `client/change-requests/` for a matching prepared brief (for lead scoring: `001-lead-scoring.md`) and use it as the specification. Ask only if something material is ambiguous.
2. **Document** it: use the matching file, or create `client/change-requests/NNN-short-name.md` (request, rules, acceptance checks). Set status to "In progress".
3. **Impact:** affected modules, files, contracts, teammates.
4. **Team:** use the active teammates. If none is active, say so; this command authorises spawning a fresh native team with only the roles needed (same spawn rules as `.claude/skills/start-agency/SKILL.md`, phases 2 and 3). Never pretend the old team is still active. If the application has not been built yet, say so and stop.
5. **Tasks:** new shared tasks with owners and dependencies (data → service → UI → tests).
6. **Coordinate:** ask teammates to agree interfaces directly. You update contracts and configuration; you do not implement the feature.
7. **Verify:** Sophia tests the new rules and boundaries and runs the regression suite; then run all gates.
8. **Summarise:** what changed, who did what, test output, limitations. Set the request status to "Delivered" only if verified.
