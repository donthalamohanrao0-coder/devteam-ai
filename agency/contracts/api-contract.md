# API Contract

Owner: **ryan-backend**, confirmed with **alex-frontend** by direct message before pages depend on it. Endpoints are implemented and alex-frontend has accepted the contract.

## Envelope

```json
{ "success": true, "data": {}, "meta": {} }
```
```json
{ "success": false, "error": { "code": "VALIDATION_ERROR", "message": "The provided information is invalid.", "fields": {} } }
```

`fields` maps a field path to a message: `{ "maxBudget": "Must be at least the minimum budget" }`.

| Code | HTTP |
|---|---|
| VALIDATION_ERROR | 400 |
| INVALID_PHONE | 400 |
| NOT_FOUND | 404 |
| DUPLICATE_PHONE (`meta.existingLeadId`, `meta.archived`) | 409 |
| SCHEDULE_CONFLICT (`meta.conflictingVisitId`) | 409 |
| INVALID_STATE (for example completing a cancelled visit) | 409 |
| INTERNAL_ERROR (no stack traces) | 500 |

## Conventions

- **Validation:** Zod on every body and query. Unknown body keys rejected. Strings trimmed; empty optional strings become null.
- **Pagination:** `page` (≥1, default 1), `pageSize` (default 20, max 100). `meta: { page, pageSize, total, totalPages }`.
- **Sorting:** `sort=<field>&order=asc|desc`, allow-listed fields only.
- **Filters:** repeatable for multi-select (`stage=NEW&stage=CONTACTED`). `q` searches text.
- **Dates:** ISO 8601 UTC in payloads. `from`/`to` are IST calendar dates (`YYYY-MM-DD`), both inclusive. Dashboard and reports also accept `range=today|7d|30d|month|custom`.
- **Currency:** integers in whole rupees; formatting happens in the UI.
- **Archive:** lists exclude archived records unless `archived=true` (only archived) or `archived=all`.
- **Duplicates:** checked on normalised phone across all leads, on create and on edit.
- **Route handlers** that read data must run dynamically (no static caching).

## Endpoints

| Method and path | Purpose / key inputs | `data` |
|---|---|---|
| GET /api/dashboard | range, from, to | `{ metrics, charts, sections }` |
| GET /api/leads | q, stage, sourceId, assignedToId, propertyType, city, archived, sort, page | `Lead[]` |
| POST /api/leads | lead fields | `Lead` (201) |
| GET /api/leads/export | same filters as list | CSV file |
| GET /api/leads/[id] | | `LeadDetail` (notes, properties, follow-ups, visits) |
| PATCH /api/leads/[id] | partial fields, `assignedToId` | `Lead` |
| POST /api/leads/[id]/archive | | `Lead` |
| POST /api/leads/[id]/restore | | `Lead` |
| PATCH /api/leads/[id]/stage | `{ stage, closedDealValue?, closingDate?, lostReason? }` | `Lead` |
| GET /api/leads/[id]/activities | page | `Activity[]` |
| POST /api/leads/[id]/notes | `{ body }` | `Note` |
| POST /api/leads/[id]/properties | `{ propertyId }` | link |
| DELETE /api/leads/[id]/properties/[propertyId] | | `{}` |
| GET /api/pipeline | q, assignedToId | `{ columns: [{ stage, count, value, leads: PipelineCard[] }] }` |
| GET /api/properties | q, type, status, location, minPrice, maxPrice, archived, sort, page | `Property[]` |
| POST /api/properties | property fields | `Property` (201) |
| GET /api/properties/[id] | | `Property` with interested leads |
| PATCH /api/properties/[id] | partial | `Property` |
| POST /api/properties/[id]/archive | | `Property` |
| GET /api/follow-ups | view=today\|upcoming\|overdue\|completed, assignedToId, status, leadId, page | `FollowUp[]` with lead |
| POST /api/follow-ups | `{ leadId, assignedToId, type, dueAt, notes? }` | `FollowUp` (201) |
| PATCH /api/follow-ups/[id] | `{ action: "update"\|"complete"\|"reschedule"\|"cancel", ... }` | `FollowUp` |
| GET /api/site-visits | from, to, status, assignedToId, leadId, page | `SiteVisit[]` with lead and property |
| POST /api/site-visits | `{ leadId, propertyId, assignedToId, startAt, durationMinutes=60, meetingDetails? }` | `SiteVisit` (201) |
| PATCH /api/site-visits/[id] | `{ action: "update"\|"reschedule"\|"complete"\|"cancel", feedback?, ... }` | `SiteVisit` |
| GET /api/team | active | `Salesperson[]` with stats |
| POST /api/team | `{ name, email, phone, jobTitle }` | `Salesperson` (201) |
| GET /api/team/[id] | | `Salesperson` with leads and stats |
| PATCH /api/team/[id] | partial, `isActive` | `Salesperson` |
| GET /api/reports | type=sources\|salespeople\|conversion\|property-demand\|deal-value\|follow-ups\|site-visits, range | report rows and totals |
| GET /api/reports/export | same | CSV file |
| GET /api/settings | | `AgencySettings` |
| PATCH /api/settings | partial | `AgencySettings` |
| GET /api/lead-sources | | `LeadSource[]` |
| POST /api/lead-sources | `{ name }` | `LeadSource` |
| PATCH /api/lead-sources/[id] | `{ name?, isActive?, sortOrder? }` | `LeadSource` |

## Confirmed additions (from ryan-backend)

- `DUPLICATE_PHONE` also returns `meta.existingLeadName`.
- Lead sort fields: `createdAt`, `updatedAt`, `fullName`, `code`, `maxBudget` (not `stage`).
- `assignedToId=unassigned` is accepted on leads and pipeline.
- `POST /api/leads` accepts `notes`.
- `GET /api/reports` returns `{ type, range, columns: [{ key, label, kind }], rows, totals }`.
- `conversionRate` is a percentage 0-100 or `null`, and counts archived won and lost leads.
- Custom date ranges are limited to five years.
- Pending follow-ups and scheduled visits of archived leads are hidden and not counted.
- Archived leads reject stage changes, follow-up and visit scheduling, and property linking.
- Settings `currency` and `timezone` are read-only.
- Known limitation: there is no property unarchive.

## CSV

UTF-8 with BOM (for Excel), header row, IST dates, plain integer rupees. Prefix any cell beginning with `=`, `+`, `-`, `@`, tab or carriage return with `'`.

## Example

`POST /api/leads`
```json
{ "fullName": "Ananya Rao", "phone": "60000 00001", "city": "Hyderabad", "preferredLocation": "Kondapur",
  "minBudget": 8000000, "maxBudget": 11000000, "propertyType": "APARTMENT",
  "purchaseTimeline": "DAYS_31_90", "sourceId": "src_website" }
```
`201` → `{ "success": true, "data": { "id": "...", "code": "LD-0121", "stage": "NEW", "phoneNormalized": "+916000000001" }, "meta": {} }`
