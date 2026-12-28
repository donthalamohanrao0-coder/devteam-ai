---
name: finish-agency
description: Deliver the project and shut down the Agent Team properly. User-invoked only.
disable-model-invocation: true
---

# Finish the agency

Only the Team Lead runs this.

1. Review `TaskList`; list outstanding tasks.
2. Verify completed work against evidence.
3. Ask each active teammate for a final summary (done, open, limitations). Wait for the replies.
4. Run final gates where appropriate. Record real results.
5. Write in `agency/reports/`:
   - `final-delivery.md`: what was built, how to run it, state of every acceptance criterion
   - `qa-report.md`: finalised with Sophia (tests run, results, defects, untested areas)
   - `team-contributions.md`: who did what and the collaboration that really happened
   - `client-handover.md`: plain-language guide for UrbanNest, including limitations
6. State the current development state and every unresolved issue.
7. Send each teammate a shutdown request (`SendMessage` with `{"type": "shutdown_request"}`).
8. Wait for each confirmation. If one rejects because work is unfinished, handle that work (let it finish, or record it) and ask again. Do not force-stop important work; report a teammate that does not respond.
9. Cleanup is automatic when the lead session exits normally. If this version provides a team cleanup tool, use it. Never delete anything under `~/.claude/` by hand.

Do not remove source code, documents, reports or database content.

If no team is active, say so, skip steps 3, 7 and 8, and produce the documents from the repository, marked as such.
