# UrbanNest CRM: Client Requirements

**From:** Owner, UrbanNest Properties, Hyderabad
**To:** DevTeam AI
**Subject:** We need one system to run our sales

---

Hello team,

We are a 12-person real estate agency. We sell apartments, independent houses, villas and commercial property in Hyderabad. Enquiries come from our website, WhatsApp, Facebook, Instagram and Google ads, property portals, referrals and people walking into the office.

We are losing business because we cannot keep track of them:

1. Leads are spread across several spreadsheets.
2. Each salesperson keeps their own customer information.
3. Important follow-ups are missed.
4. I cannot see the sales pipeline.
5. Property details are scattered across documents.
6. Site visits are scheduled by hand.
7. The same customer gets entered twice.
8. I have little visibility into team performance.
9. There is no single history of what we discussed with a customer.
10. Monthly reporting takes days.

**What I want:** one place to manage leads, properties, the sales pipeline, follow-ups, site visits and business numbers. It must look professional, be fast, and be easy for salespeople who are not technical.

Money is in Indian Rupees. Dates and times are India time (Asia/Kolkata). Please use only made-up data.

---

## 1. Project boundaries

**In scope:** the ten modules below, running locally, with a real database.

**Out of scope:** user login and roles, WhatsApp/email/SMS sending, ad platform or portal integrations, payments, commission calculation, file uploads, mobile apps, cloud hosting, AI features.

## 2. User stories

| ID | As a | I want to | So that |
|---|---|---|---|
| US-01 | salesperson | add an enquiry quickly | no lead is lost |
| US-02 | salesperson | be warned about a duplicate phone number | one customer has one record |
| US-03 | salesperson | see today's and overdue follow-ups | I call people on time |
| US-04 | salesperson | move a customer along the pipeline | everyone knows where they stand |
| US-05 | salesperson | schedule a site visit without clashing | I am never double-booked |
| US-06 | salesperson | see a customer's full history | I don't ask the same thing twice |
| US-07 | salesperson | link properties to a customer | I can discuss the right options |
| US-08 | manager | filter leads by stage, source and salesperson | I can coach the team |
| US-09 | manager | see team performance | I can reassign work fairly |
| US-10 | owner | see a live dashboard | I understand the business at a glance |
| US-11 | owner | export reports as CSV | I can share them with my accountant |
| US-12 | owner | update agency details and lead sources | the system matches our business |

## 3. Functional requirements

### M1: Dashboard

**Figures:** total leads, new leads this month, qualified leads, scheduled site visits, active opportunities, closed deals, conversion rate, total closed deal value, upcoming follow-ups, overdue follow-ups.

**Charts:** lead acquisition trend, leads by source, pipeline distribution, monthly closed deal value, salesperson performance, property type preferences.

**Sections:** recent customer activity, upcoming site visits, priority follow-ups (overdue first), recent leads, top-performing salespeople.

**Date filter:** Today, Last 7 days, Last 30 days (default), This month, Custom range.

Every figure is calculated from database records. Nothing is typed in by hand.

#### Definitions (IST calendar days)

| Metric | Definition | Follows date filter? |
|---|---|---|
| Total leads | Non-archived leads | No (current) |
| New leads this month | Non-archived leads created in the current month | No (this month) |
| Qualified leads | Non-archived leads currently in Qualified, Site Visit Scheduled or Negotiation | No (current) |
| Scheduled site visits | Visits with status Scheduled starting now or later | No (current) |
| Active opportunities | Non-archived leads currently in Site Visit Scheduled or Negotiation | No (current) |
| Closed deals | Closed Won leads with closing date in range | Yes |
| Closed deal value | Sum of closed deal values for those deals | Yes |
| Conversion rate | Won ÷ (Won + Lost), by closing / lost date in range. Show "—" when there are none | Yes |
| Upcoming follow-ups | Pending follow-ups due now or later | No (current) |
| Overdue follow-ups | Pending follow-ups with a due time in the past | No (current) |

Lead acquisition, leads by source, salesperson performance and property preferences follow the date filter. Monthly closed value always shows the last 12 months. Archived leads are excluded from current counts, but a deal that was won still counts in closed deal history. Closed deal value is **not** agency commission revenue and must never be labelled "revenue".

### M2: Lead management

Add, edit, view, archive, restore, search, filter, sort, paginate, assign a salesperson, add notes, schedule a follow-up, schedule a site visit, export CSV.

**Fields:** lead ID, full name*, phone*, email, city*, preferred location, minimum budget, maximum budget, preferred property type*, purchase timeline, lead source*, pipeline stage*, assigned salesperson, requirements, notes, created date, updated date. (\* required)

**Purchase timeline options:** Within 30 days, 31–90 days, 91–180 days, More than 180 days, Not known.

### M3: Sales pipeline

A Kanban board with drag and drop. Stages: New Lead → Contacted → Qualified → Site Visit Scheduled → Negotiation → Closed Won / Closed Lost.

Each card shows customer name, budget range, property type, salesperson, source, next follow-up and stage. Columns show lead count and value (open stages: sum of maximum budgets, labelled "Budget potential"; Closed Won: closed deal value). Filter by salesperson and search customers. Every card also has a "Move to stage" menu that works by keyboard.

### M4: Properties

Add, edit, view, archive, search, filter, grid view, list view, link to interested leads.

**Fields:** property ID, name, type, location, city, builder, price, area (sq ft), bedrooms, bathrooms, availability status, description, amenities, image reference, created date.

**Types:** Apartment, Villa, Independent House, Residential Plot, Commercial Property. **Statuses:** Available, Reserved, Sold, Inactive. Plots and commercial property may have no bedrooms. Images are local files; no remote image links.

### M5: Follow-ups

Schedule, edit, complete, reschedule, cancel; filter by salesperson and status. Categories: Phone call, WhatsApp, Email, Meeting, General reminder. Views: Today, Upcoming, Overdue, Completed. Each shows notes and the linked customer.

### M6: Site visits

Schedule (customer, property, salesperson, date, time, duration, meeting details), reschedule, mark completed or cancelled, record customer feedback. Views: calendar, list, upcoming, completed.

### M7: Customer history

A timeline per customer recording: lead created, lead updated, stage changed, salesperson assigned, note added, follow-up scheduled and completed, site visit scheduled and completed, property linked, deal closed.

### M8: Team

View, add, edit, activate and deactivate salespeople; see each person's assigned leads, closed deals and conversion statistics. No login accounts.

### M9: Reports

Lead source performance, salesperson performance, conversion rates, property demand, closed deal value, follow-up completion rate, site visit outcomes. Date range selection and CSV export.

### M10: Settings

Agency name, contact details, currency display, timezone display, lead sources, basic display preferences (table page size; compact or full rupee format). Settings are saved.

## 4. Business rules

| ID | Rule |
|---|---|
| BR-01 | Indian mobile numbers are stored as +91 followed by 10 digits starting 6–9. Spaces, hyphens, brackets, a leading 0, 91 or +91 are accepted on input |
| BR-02 | Invalid phone numbers are rejected |
| BR-03 | No two leads, including archived ones, may share a normalised phone number. The message names the existing lead and offers to open or restore it |
| BR-04 | Email, when given, must be valid |
| BR-05 | Minimum budget cannot exceed maximum budget |
| BR-06 | Required fields are checked in the browser and on the server |
| BR-07 | Archived leads are hidden from active lists by default |
| BR-08 | Closed Won requires a deal value above zero and a closing date that is not in the future |
| BR-09 | Closed Lost requires a reason |
| BR-10 | Reopening a closed lead clears its closing details; the history keeps them |
| BR-11 | One salesperson cannot have two scheduled visits whose time ranges overlap. Back-to-back visits are allowed |
| BR-12 | Inactive salespeople cannot receive new assignments; existing ones stay until reassigned |
| BR-13 | Scheduling a visit for a lead in New, Contacted or Qualified moves it to Site Visit Scheduled |
| BR-14 | Every important customer interaction creates a history record |
| BR-15 | Archived or Inactive/Sold properties cannot be chosen for new site visits |

## 5. Non-functional requirements

| Area | Requirement |
|---|---|
| Performance | With the demo data, pages and filters respond in under 1 second on a normal laptop |
| Usability | A new salesperson can add a lead and schedule a follow-up without training |
| Accessibility | Keyboard usable, visible focus, labelled fields, WCAG 2.1 AA colour contrast |
| Responsive | Works at 1440px, 1024px, 768px and 390px widths |
| Reliability | Data survives a server restart; errors show a clear message and a retry |
| Security | Server validates all input; no secrets in the code; CSV export is protected against spreadsheet formula injection |
| Privacy | Fictional data only; no calls or messages are ever sent |
| Portability | Runs locally on macOS with Node.js; no paid or external services |

## 6. Acceptance criteria

The full, testable list is in `agency/contracts/acceptance-criteria.md`. In short: I can add a customer, avoid duplicates, move them through the pipeline, follow up, take them on a site visit, close the deal, see it on the dashboard and in reports, and it is all still there tomorrow.

Regards,
Owner, UrbanNest Properties
