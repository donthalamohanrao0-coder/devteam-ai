# Design Contract

Owner: **emma-design**. The app will be shown on YouTube, so it must look like commercial software a real agency would buy.

## Direction

Premium light theme, information-dense and calm. Take cues from the discipline of Attio, Linear, Stripe Dashboard, HubSpot and Twenty CRM; copy none of them. UrbanNest has its own identity.

**Do:** white surfaces on soft grey, deep navy type, one blue accent, subtle borders, consistent spacing, minimal shadow, restrained motion.
**Avoid:** strong gradients, neon, glassmorphism, decorative icons, oversized cards, large empty areas, stock illustrations, emoji, AI branding, fake metrics, placeholder charts, the same card repeated everywhere.

## Colour tokens (in `src/styles/globals.css`)

| Token | Value | Use |
|---|---|---|
| background | #F6F8FB | app |
| sidebar / card | #FFFFFF | surfaces |
| foreground | #101828 | primary text |
| muted-foreground | #667085 | secondary text |
| primary / primary-hover | #2563EB / #1D4ED8 | actions, focus |
| border | #E4E7EC | dividers |
| success / warning / destructive | #16A34A / #D97706 / #DC2626 | status |
| navy | #0F172A | brand |

Success and warning colours fail AA contrast as small text on white. Use them for fills, dots and icons; use a darker shade for text on a tinted badge. Never signal status by colour alone.

**Charts:** a fixed categorical order starting with the primary blue; the same category keeps the same colour on every chart; labelled axes with ₹ lakh/crore units; tooltips; a text or table alternative.

## Type, spacing, shape

- Geist (installed locally through the `geist` package, so it works offline).
- Body 14px, table 13–14px, page title 22–24px, metric value 24–28px, tabular numerals for figures. Readable in a 1080p recording: nothing below 12px.
- 4px spacing grid. Radius 8px controls, 10–12px panels. 1px borders; shadow only on overlays.

## Layout

**Sidebar (240px, collapsible to 64px):** logo; Overview, Leads, Pipeline, Properties, Follow-ups, Site Visits, Team, Reports, Settings.
**Top bar:** breadcrumbs, page heading, working search where offered, "Add lead", date filter where relevant, profile display.
**Footer or About:** "Built with Claude Code | Build with Mohan".

| Width | Behaviour |
|---|---|
| ≥1280 | full sidebar, multi-column dashboard |
| 768–1279 | collapsed sidebar, two columns |
| <768 | sidebar in a drawer, one column, tables scroll or become cards |

## Required patterns

Data table (sticky header, sort, filters, pagination) · customer detail drawer · status and stage badges · forms with inline errors and an error summary · dialog layout · confirmation dialog for archive/cancel/deactivate · toasts · loading skeletons shaped like content · empty states with one next action · error state with retry · metric tile · chart panel · Kanban column and card · timeline item · calendar.

## Accessibility

WCAG 2.1 AA; full keyboard use; visible focus ring; labelled inputs; dialogs trap and restore focus; errors linked with `aria-describedby`; respect `prefers-reduced-motion`; drag and drop always has a "Move to stage" menu.

## Branding

Logo: `public/logo.svg` (starter version; Emma may refine it, keeping it original).
