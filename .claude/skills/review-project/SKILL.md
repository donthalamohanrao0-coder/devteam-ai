---
name: review-project
description: Review UrbanNest CRM against requirements and acceptance criteria and write a findings report. User-invoked only.
disable-model-invocation: true
---

# Project review

Review, do not fix. Fixes happen only if the owner asks.

Cover: requirements and feature completeness, architecture, frontend quality, database relationships, API behaviour, validation, error handling, responsive layout, accessibility, performance, test coverage, business logic (especially metric definitions and IST boundaries), code quality.

Use active teammates to review areas they did **not** write where practical (for example Sophia: behaviour; Emma: visuals and accessibility; Ryan: data queries; David: API data use). Without a team, review it yourself and say so.

Run the gates and exercise the app. Check every item in `agency/contracts/acceptance-criteria.md`: Met / Not met / Not verified.

Write `agency/reports/project-review.md`:
- Scope, date, commands run with results
- Acceptance table
- Findings classified **Critical, High, Medium, Low, Improvement**, each with evidence (file:line, output, steps) and a recommended fix

Passing local tests does not make the app production-ready. State what is missing for production (authentication, authorisation, backups, hardening, monitoring).
