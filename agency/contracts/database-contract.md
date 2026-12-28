# Database Contract (preliminary)

Owner of the implementation: **david-database**, agreed with **ryan-backend**. Schema and first migration (`20261226155853_init`) are in place.

## Conventions

- **Primary keys:** `String @id @default(cuid())`. Leads and properties also have a unique, human-readable `code` (`LD-0001`, `PR-0001`).
- **Money:** `Int`, whole Indian rupees. Validate `0..2_000_000_000` (Prisma `Int` is 32-bit). Never `Float`. Test that sums above 2,147,483,647 aggregate correctly.
- **Area:** `Int` square feet.
- **Timestamps:** `DateTime` in UTC. Convert to `Asia/Kolkata` only for display, grouping and filtering.
- **Date-only values** (closing date): store the UTC instant of 00:00 IST for that day.
- **Enums:** Prisma enums if the installed Prisma supports them for SQLite; otherwise strings validated by Zod.
- **Amenities:** `Json` string array.

## Entities

| Entity | Fields (besides id, createdAt, updatedAt) |
|---|---|
| Salesperson | name, email (unique), phone, jobTitle, isActive (default true) |
| LeadSource | name (unique), isActive, sortOrder |
| Lead | code (unique), fullName, phone (as entered), **phoneNormalized (unique)**, email?, city, preferredLocation?, minBudget?, maxBudget?, propertyType, purchaseTimeline, sourceId, stage, assignedToId?, requirements?, closedDealValue?, closingDate?, lostReason?, lostAt?, archivedAt? |
| Note | leadId, body, authorId? |
| Property | code (unique), name, type, location, city, builder, price, areaSqft, bedrooms?, bathrooms?, status, description, amenities, imageRef?, archivedAt? |
| LeadProperty | leadId, propertyId; unique (leadId, propertyId) |
| FollowUp | leadId, assignedToId, type, dueAt, status (PENDING/COMPLETED/CANCELLED), notes?, completedAt?, cancelledAt? |
| SiteVisit | leadId, propertyId, assignedToId, startAt, endAt, status (SCHEDULED/COMPLETED/CANCELLED), meetingDetails?, feedback?, completedAt?, cancelledAt? |
| Activity | leadId, type, summary, metadata (Json?), actorId?, occurredAt |
| AgencySettings | single row (`id = "default"`): agencyName, email, phone, address, currency ("INR"), timezone ("Asia/Kolkata"), pageSize (Int, default 20), currencyStyle (COMPACT/FULL), demoSeededAt? (seed bookkeeping, not exposed by the API) |
| Counter | name, value: sequence for `LD-` / `PR-` codes, read only through `nextCode()` in `src/server/db.ts` |

The lead "notes" field in the requirements is the `Note` relation.

**Stages:** NEW, CONTACTED, QUALIFIED, SITE_VISIT_SCHEDULED, NEGOTIATION, CLOSED_WON, CLOSED_LOST.
**Property types:** APARTMENT, VILLA, INDEPENDENT_HOUSE, RESIDENTIAL_PLOT, COMMERCIAL.
**Property status:** AVAILABLE, RESERVED, SOLD, INACTIVE.
**Timeline:** WITHIN_30_DAYS, DAYS_31_90, DAYS_91_180, OVER_180_DAYS, UNKNOWN.
**Follow-up type:** PHONE_CALL, WHATSAPP, EMAIL, MEETING, REMINDER.
**Activity type:** LEAD_CREATED, LEAD_UPDATED, LEAD_ARCHIVED, LEAD_RESTORED, STAGE_CHANGED, SALESPERSON_ASSIGNED, NOTE_ADDED, FOLLOW_UP_SCHEDULED, FOLLOW_UP_UPDATED, FOLLOW_UP_COMPLETED, FOLLOW_UP_CANCELLED, VISIT_SCHEDULED, VISIT_RESCHEDULED, VISIT_COMPLETED, VISIT_CANCELLED, PROPERTY_LINKED, PROPERTY_UNLINKED, DEAL_CLOSED_WON, DEAL_CLOSED_LOST.

## ER diagram

```mermaid
erDiagram
    SALESPERSON ||--o{ LEAD : "is assigned"
    LEADSOURCE ||--o{ LEAD : "brings"
    LEAD ||--o{ NOTE : has
    LEAD ||--o{ FOLLOWUP : has
    LEAD ||--o{ SITEVISIT : has
    LEAD ||--o{ ACTIVITY : records
    LEAD ||--o{ LEADPROPERTY : "interested in"
    PROPERTY ||--o{ LEADPROPERTY : "linked to"
    PROPERTY ||--o{ SITEVISIT : hosts
    SALESPERSON ||--o{ FOLLOWUP : performs
    SALESPERSON ||--o{ SITEVISIT : conducts
    AGENCYSETTINGS {
        string id PK
        string agencyName
    }
```

## Indexes

Lead: `phoneNormalized` (unique), (`archivedAt`, `stage`), `assignedToId`, `sourceId`, `createdAt`, `closingDate`.
FollowUp: (`status`, `dueAt`), `leadId`, `assignedToId`.
SiteVisit: (`assignedToId`, `status`, `startAt`), `leadId`, `propertyId`.
Activity: (`leadId`, `occurredAt`), `occurredAt`.
Property: (`archivedAt`, `status`), `type`, `location`.

## Integrity

- No hard deletes of leads, properties or salespeople: archive or deactivate.
- Foreign keys enforced. `onDelete: Restrict` for salesperson, source and property; `Cascade` only for children of a lead (used by demo reset).
- `phoneNormalized` is the final duplicate guard; a unique violation maps to `DUPLICATE_PHONE`.
- The visit overlap check and insert happen in one transaction: conflict if `newStart < existing.endAt && existing.startAt < newEnd` for the same salesperson among SCHEDULED visits (excluding itself on reschedule).
- A change and its Activity record are written in the same transaction. Activities are never edited.

## Phone normalisation

Strip spaces, hyphens, dots, brackets → remove a leading `+91`, `91` (only when 12 digits) or `0` → require `^[6-9]\d{9}$` → store `+91XXXXXXXXXX`.

## Deal closure

- **Won:** `closedDealValue > 0` and `closingDate` (not after today IST) required; lost fields null.
- **Lost:** non-empty `lostReason`; `lostAt` set; won fields null.
- **Reopen:** clear all closing fields; Activity metadata keeps the old values.

## Seed requirements (built during development)

| Data | Minimum |
|---|---|
| Leads | 120 |
| Properties | 24 |
| Salespeople | 8 |
| Follow-ups | 60 |
| Site visits | 30 |
| Activities | 150 |
| Notes | 40 |

- Hyderabad localities from the business context; realistic budgets (about ₹35 lakh to ₹8 crore).
- Fictional names; emails at `example.com`; phones from an obviously synthetic sequence such as `+91 60000 0NNNN`. Never dialled.
- All dates **relative to now**, so Today, Last 7 days and This month always show data.
- Meaningful mix of open, qualified, won, lost; upcoming, overdue and completed follow-ups; upcoming and completed visits; some visits today.
- No overlapping scheduled visits; Activities consistent with the records they describe.
- Deterministic (fixed random seed).
- **Safe to re-run:** the seed refuses to write into a non-empty database. Reset is a separate, explicit command that only works on a database marked as demo data, and never runs automatically.
- Property images: local, original SVG placeholders per property type.
