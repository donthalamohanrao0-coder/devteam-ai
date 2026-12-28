/**
 * Deterministic demo data. All dates are relative to `now`, the random sequence is fixed,
 * and nothing is written in the future except follow-up due times and scheduled visit slots.
 */
import type { Prisma } from "@/generated/prisma/client";
import type {
  ActivityType,
  FollowUpType,
  LeadStage,
  PropertyType,
  PurchaseTimeline,
} from "@/generated/prisma/enums";
import { formatCode } from "@/server/db";
import { addDays, istDate, istStartOfDay } from "@/server/lib/ist";

import {
  FIRST_NAMES,
  FOLLOW_UP_NOTES,
  LAST_NAMES,
  LOCALITIES,
  LOST_REASONS,
  NOTE_BODIES,
  PROPERTIES,
  REQUIREMENTS,
  SALESPEOPLE,
  SOURCES,
  VISIT_FEEDBACK,
} from "./catalog";

const LEAD_COUNT = 120;
const HOUR = 3_600_000;
const DAY = 24 * HOUR;

const OPEN_STAGES: LeadStage[] = [
  "NEW",
  "CONTACTED",
  "QUALIFIED",
  "SITE_VISIT_SCHEDULED",
  "NEGOTIATION",
];
/** Days ago each deal closed; the small values keep short date ranges populated. */
const WON_DAYS = [
  0, 1, 4, 9, 15, 22, 28, 40, 55, 70, 90, 115, 140, 170, 200, 230, 260, 290, 320, 345,
];
const LOST_DAYS = [0, 3, 11, 20, 33, 48, 75, 100, 130, 180, 220, 260, 300, 340];
const OPEN_COUNTS: [LeadStage, number][] = [
  ["NEW", 22],
  ["CONTACTED", 20],
  ["QUALIFIED", 18],
  ["SITE_VISIT_SCHEDULED", 14],
  ["NEGOTIATION", 12],
];

const STAGE_LABELS: Record<LeadStage, string> = {
  NEW: "New Lead",
  CONTACTED: "Contacted",
  QUALIFIED: "Qualified",
  SITE_VISIT_SCHEDULED: "Site Visit Scheduled",
  NEGOTIATION: "Negotiation",
  CLOSED_WON: "Closed Won",
  CLOSED_LOST: "Closed Lost",
};

const FOLLOW_UP_LABELS: Record<FollowUpType, string> = {
  PHONE_CALL: "Phone call",
  WHATSAPP: "WhatsApp",
  EMAIL: "Email",
  MEETING: "Meeting",
  REMINDER: "Reminder",
};

const BUDGET_LAKH: Record<PropertyType, [number, number]> = {
  APARTMENT: [35, 190],
  VILLA: [250, 700],
  INDEPENDENT_HOUSE: [100, 230],
  RESIDENTIAL_PLOT: [70, 180],
  COMMERCIAL: [120, 320],
};

function mulberry32(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

const pad = (n: number, width: number) => String(n).padStart(width, "0");
/** Obviously synthetic sequence; never dialled. */
const phoneNumber = (n: number) => `+9160000${pad(n, 5)}`;

export async function seedDemo(tx: Prisma.TransactionClient, now: Date): Promise<void> {
  const random = mulberry32(20_260_101);
  const int = (min: number, max: number) => min + Math.floor(random() * (max - min + 1));
  const pick = <T>(items: readonly T[]): T => items[Math.floor(random() * items.length)]!;
  const chance = (p: number) => random() < p;

  const today = istDate(now);
  const todayStart = istStartOfDay(today);
  /** Instant at an IST hour, `offset` days from today (negative is the past). */
  const at = (offset: number, hour: number, minute = 0) =>
    new Date(istStartOfDay(addDays(today, offset)).getTime() + hour * HOUR + minute * 60_000);
  /** Like `at` for past days, but never later than now. */
  const past = (daysAgo: number, hour: number) => {
    const value = at(-daysAgo, hour, int(0, 59));
    if (value <= now) return value;
    return new Date(todayStart.getTime() + (now.getTime() - todayStart.getTime()) * random());
  };
  const between = (from: Date, to: Date, fraction: number) =>
    new Date(from.getTime() + Math.max(0, to.getTime() - from.getTime()) * fraction);

  const foundedAt = at(-500, 10);
  const stamps = { createdAt: foundedAt, updatedAt: foundedAt };

  const people = SALESPEOPLE.map((person, i) => ({
    id: `sp_${pad(i + 1, 2)}`,
    ...person,
    email: `${person.name.toLowerCase().replaceAll(" ", ".")}@example.com`,
    phone: phoneNumber(9001 + i),
    ...stamps,
  }));
  const properties = PROPERTIES.map((property, i) => ({
    ...property,
    code: formatCode("property", i + 1),
    ...stamps,
  }));
  type SeedProperty = (typeof properties)[number];

  await tx.salesperson.createMany({ data: people });
  await tx.leadSource.createMany({
    data: SOURCES.map((s, i) => ({ id: s.id, name: s.name, sortOrder: i, ...stamps })),
  });
  await tx.property.createMany({ data: properties });

  const sourcePool = SOURCES.flatMap((s) => Array<(typeof SOURCES)[number]>(s.weight).fill(s));
  const typePool: PropertyType[] = [
    ...Array<PropertyType>(10).fill("APARTMENT"),
    ...Array<PropertyType>(4).fill("VILLA"),
    ...Array<PropertyType>(3).fill("INDEPENDENT_HOUSE"),
    ...Array<PropertyType>(2).fill("RESIDENTIAL_PLOT"),
    ...Array<PropertyType>(1).fill("COMMERCIAL"),
  ];

  // Plan stage and age first, then number the leads oldest first.
  const plans: { stage: LeadStage; age: number; closedDaysAgo: number | null; index: number }[] =
    [];
  for (const [stage, count] of OPEN_COUNTS) {
    for (let i = 0; i < count; i++) {
      // The first few NEW leads arrive today and this week so short ranges are never empty.
      const age =
        stage === "NEW"
          ? i < 4
            ? 0
            : int(1, 12)
          : stage === "CONTACTED"
            ? int(2, 35)
            : int(8, 90);
      plans.push({ stage, age, closedDaysAgo: null, index: i });
    }
  }
  WON_DAYS.forEach((days, i) =>
    plans.push({ stage: "CLOSED_WON", age: days + int(20, 75), closedDaysAgo: days, index: i }),
  );
  LOST_DAYS.forEach((days, i) =>
    plans.push({ stage: "CLOSED_LOST", age: days + int(12, 60), closedDaysAgo: days, index: i }),
  );
  plans.sort((a, b) => b.age - a.age);

  const leads: Prisma.LeadCreateManyInput[] = [];
  const notes: Prisma.NoteCreateManyInput[] = [];
  const links: Prisma.LeadPropertyCreateManyInput[] = [];
  const followUps: Prisma.FollowUpCreateManyInput[] = [];
  const visits: Prisma.SiteVisitCreateManyInput[] = [];
  const activities: Prisma.ActivityCreateManyInput[] = [];

  /** Visit slots already taken per salesperson, so no two visits overlap. */
  const booked = new Set<string>();
  const freeSlot = (personId: string, offset: number, preferred: number) => {
    const hours = [10, 12, 14, 16, 18];
    for (let day = 0; day < 30; day++) {
      for (let i = 0; i < hours.length; i++) {
        const hour = hours[(hours.indexOf(preferred) + i) % hours.length]!;
        // Past visits move further back when full, future ones further ahead.
        const shifted = offset < 0 ? offset - day : offset + day;
        const key = `${personId}:${shifted}:${hour}`;
        if (!booked.has(key)) {
          booked.add(key);
          return at(shifted, hour);
        }
      }
    }
    throw new Error("No free visit slot");
  };

  let pendingCount = 0;
  let scheduledCount = 0;

  plans.forEach((plan, position) => {
    const n = position + 1;
    const id = `lead_${pad(n, 3)}`;
    const { stage, closedDaysAgo } = plan;
    const createdAt = past(plan.age, int(9, 19));
    const source = pick(sourcePool);
    const fullName = `${FIRST_NAMES[(n * 7) % FIRST_NAMES.length]} ${LAST_NAMES[(n * 5 + Math.floor(n / 16)) % LAST_NAMES.length]}`;
    const unassigned = stage === "NEW" && plan.index % 5 === 4;
    const person = people[(n + int(0, 2)) % people.length]!;
    const assignedToId = unassigned ? null : person.id;
    const propertyType = typePool[int(0, typePool.length - 1)]!;
    const [low, high] = BUDGET_LAKH[propertyType];
    const minLakh = Math.round(int(low, high - 20) / 5) * 5;
    const maxLakh = Math.min(800, minLakh + int(3, 12) * 5);
    const closedAt = closedDaysAgo === null ? null : past(closedDaysAgo, int(11, 18));
    /** History of an open lead runs up to now; a closed lead stops at closing. */
    const end = closedAt ?? now;
    let updatedAt = createdAt;

    const log = (
      type: ActivityType,
      when: Date,
      summary: string,
      metadata: Prisma.InputJsonValue,
    ) => {
      if (when > updatedAt) updatedAt = when;
      activities.push({
        leadId: id,
        type,
        summary,
        metadata,
        actorId: assignedToId,
        occurredAt: when,
        createdAt: when,
        updatedAt: when,
      });
    };

    log("LEAD_CREATED", createdAt, `Lead created from ${source.name}`, { sourceId: source.id });
    if (assignedToId) {
      log("SALESPERSON_ASSIGNED", between(createdAt, end, 0.02), `Assigned to ${person.name}`, {
        toId: person.id,
        toName: person.name,
      });
    }

    // Stage history leading to the current stage.
    let path: LeadStage[];
    if (stage === "CLOSED_WON") path = [...OPEN_STAGES];
    else if (stage === "CLOSED_LOST") path = OPEN_STAGES.slice(0, int(2, 5));
    else path = OPEN_STAGES.slice(0, OPEN_STAGES.indexOf(stage) + 1);
    if (closedDaysAgo !== null) path.push(stage);
    for (let i = 1; i < path.length; i++) {
      const from = path[i - 1]!;
      const to = path[i]!;
      const when =
        to === stage && closedAt ? closedAt : between(createdAt, end, (i / path.length) * 0.9);
      log(
        "STAGE_CHANGED",
        when,
        `Stage changed from ${STAGE_LABELS[from]} to ${STAGE_LABELS[to]}`,
        {
          from,
          to,
        },
      );
    }
    const reached = (value: LeadStage) => path.includes(value);

    if (chance(stage === "NEW" ? 0.2 : 0.65)) {
      for (let i = 0; i < (chance(0.2) ? 2 : 1); i++) {
        const when = between(createdAt, end, 0.15 + random() * 0.6);
        const noteId = `note_${pad(notes.length + 1, 3)}`;
        notes.push({
          id: noteId,
          leadId: id,
          body: pick(NOTE_BODIES),
          authorId: assignedToId,
          createdAt: when,
          updatedAt: when,
        });
        log("NOTE_ADDED", when, "Note added", { noteId });
      }
    }

    const matching = properties.filter((p) => p.type === propertyType);
    const open = matching.filter((p) => p.status === "AVAILABLE" || p.status === "RESERVED");
    const link = (property: SeedProperty, when: Date) => {
      if (links.some((l) => l.leadId === id && l.propertyId === property.id)) return;
      links.push({ leadId: id, propertyId: property.id, createdAt: when, updatedAt: when });
      log("PROPERTY_LINKED", when, `Linked property ${property.name}`, { propertyId: property.id });
    };
    const shortlisted = pick(open);
    if (reached("QUALIFIED")) {
      link(shortlisted, between(createdAt, end, 0.3));
      if (chance(0.35)) link(pick(open), between(createdAt, end, 0.35));
    }

    const addVisit = (
      property: SeedProperty,
      status: "SCHEDULED" | "COMPLETED" | "CANCELLED",
      startAt: Date,
      scheduledAt: Date,
    ) => {
      const visitId = `visit_${pad(visits.length + 1, 3)}`;
      const endAt = new Date(startAt.getTime() + HOUR);
      const doneAt = new Date(Math.min(now.getTime(), endAt.getTime()));
      const meta = { visitId, propertyId: property.id, startAt: startAt.toISOString() };
      visits.push({
        id: visitId,
        leadId: id,
        propertyId: property.id,
        assignedToId: person.id,
        startAt,
        endAt,
        status,
        meetingDetails: `Meet at the ${property.location} site office.`,
        feedback: status === "COMPLETED" ? pick(VISIT_FEEDBACK) : null,
        completedAt: status === "COMPLETED" ? doneAt : null,
        cancelledAt: status === "CANCELLED" ? doneAt : null,
        createdAt: scheduledAt,
        updatedAt: status === "SCHEDULED" ? scheduledAt : doneAt,
      });
      link(property, scheduledAt);
      log("VISIT_SCHEDULED", scheduledAt, `Site visit scheduled: ${property.name}`, meta);
      if (status !== "SCHEDULED") {
        const word = status === "COMPLETED" ? "completed" : "cancelled";
        log(`VISIT_${status}`, doneAt, `Site visit ${word}: ${property.name}`, meta);
      }
    };

    const pastVisit = (status: "COMPLETED" | "CANCELLED") => {
      const target = between(createdAt, end, 0.55);
      const daysAgo = Math.max(1, Math.round((todayStart.getTime() - target.getTime()) / DAY));
      const startAt = freeSlot(person.id, -daysAgo, pick([10, 12, 14, 16, 18]));
      const scheduledAt = between(
        createdAt,
        new Date(Math.min(startAt.getTime(), end.getTime())),
        0.7,
      );
      addVisit(shortlisted, status, startAt, scheduledAt);
    };

    if (stage === "SITE_VISIT_SCHEDULED") {
      // Three today, three tomorrow, the rest over the following days.
      const i = scheduledCount++;
      const offset = i < 3 ? 0 : i < 6 ? 1 : int(2, 12);
      const startAt = freeSlot(person.id, offset, [12, 16, 18][i % 3]!);
      addVisit(shortlisted, "SCHEDULED", startAt, past(int(0, 4) + 1, int(10, 17)));
    } else if (stage === "NEGOTIATION" || stage === "CLOSED_WON") {
      pastVisit("COMPLETED");
    } else if (stage === "CLOSED_LOST" && plan.index % 3 !== 2) {
      pastVisit(plan.index % 3 === 0 ? "COMPLETED" : "CANCELLED");
    }

    const addFollowUp = (
      status: "PENDING" | "COMPLETED" | "CANCELLED",
      dueAt: Date,
      scheduledAt: Date,
    ) => {
      const followUpId = `fu_${pad(followUps.length + 1, 3)}`;
      const type = pick<FollowUpType>([
        "PHONE_CALL",
        "PHONE_CALL",
        "WHATSAPP",
        "EMAIL",
        "MEETING",
        "REMINDER",
      ]);
      const doneAt = new Date(Math.min(now.getTime(), dueAt.getTime()));
      const meta = { followUpId, type, dueAt: dueAt.toISOString() };
      followUps.push({
        id: followUpId,
        leadId: id,
        assignedToId: person.id,
        type,
        dueAt,
        status,
        notes: pick(FOLLOW_UP_NOTES),
        completedAt: status === "COMPLETED" ? doneAt : null,
        cancelledAt: status === "CANCELLED" ? doneAt : null,
        createdAt: scheduledAt,
        updatedAt: status === "PENDING" ? scheduledAt : doneAt,
      });
      log(
        "FOLLOW_UP_SCHEDULED",
        scheduledAt,
        `${FOLLOW_UP_LABELS[type]} follow-up scheduled`,
        meta,
      );
      if (status !== "PENDING") {
        const word = status === "COMPLETED" ? "completed" : "cancelled";
        log(`FOLLOW_UP_${status}`, doneAt, `${FOLLOW_UP_LABELS[type]} follow-up ${word}`, meta);
      }
    };

    if (assignedToId && reached("CONTACTED") && chance(0.55)) {
      const dueAt = between(createdAt, end, 0.25 + random() * 0.4);
      addFollowUp(chance(0.15) ? "CANCELLED" : "COMPLETED", dueAt, between(createdAt, dueAt, 0.5));
    }

    if (assignedToId && closedDaysAgo === null && chance(0.9)) {
      // Rotate: overdue, due later today, upcoming, upcoming.
      const slot = pendingCount++ % 5;
      let dueAt: Date;
      if (slot === 0 && plan.age >= 2) {
        dueAt = at(-int(1, Math.min(10, plan.age - 1)), int(10, 18));
      } else if (slot === 1) {
        const endOfToday = new Date(todayStart.getTime() + DAY - 60_000);
        dueAt = between(now, endOfToday, 0.2 + random() * 0.7);
      } else {
        dueAt = at(int(1, 14), int(10, 18));
      }
      const latest = new Date(Math.min(now.getTime(), dueAt.getTime()));
      addFollowUp("PENDING", dueAt, between(createdAt, latest, 0.8));
    }

    let closedDealValue: number | null = null;
    let lostReason: string | null = null;
    if (stage === "CLOSED_WON" && closedAt) {
      closedDealValue =
        Math.round((shortlisted.price * (0.95 + random() * 0.05)) / 10_000) * 10_000;
      log("DEAL_CLOSED_WON", closedAt, "Deal closed won", {
        closedDealValue,
        closingDate: istStartOfDay(istDate(closedAt)).toISOString(),
      });
    } else if (stage === "CLOSED_LOST" && closedAt) {
      lostReason = pick(LOST_REASONS);
      log("DEAL_CLOSED_LOST", closedAt, "Deal closed lost", { lostReason });
    }

    // A few old lost leads are archived so the archived views have content.
    const archived = stage === "CLOSED_LOST" && (closedDaysAgo ?? 0) >= 220;
    const archivedAt = archived && closedAt ? between(closedAt, now, 0.5) : null;
    if (archivedAt) log("LEAD_ARCHIVED", archivedAt, "Lead archived", {});

    const phone = phoneNumber(1000 + n);
    leads.push({
      id,
      code: formatCode("lead", n),
      fullName,
      phone,
      phoneNormalized: phone,
      email: chance(0.8) ? `${fullName.toLowerCase().replaceAll(" ", ".")}.${n}@example.com` : null,
      city: "Hyderabad",
      preferredLocation: chance(0.5) ? shortlisted.location : pick(LOCALITIES),
      minBudget: minLakh * 100_000,
      maxBudget: maxLakh * 100_000,
      propertyType,
      purchaseTimeline: pick<PurchaseTimeline>([
        "WITHIN_30_DAYS",
        "DAYS_31_90",
        "DAYS_31_90",
        "DAYS_91_180",
        "OVER_180_DAYS",
        "UNKNOWN",
      ]),
      sourceId: source.id,
      stage,
      assignedToId,
      requirements: chance(0.6) ? pick(REQUIREMENTS) : null,
      closedDealValue,
      closingDate: closedDealValue && closedAt ? istStartOfDay(istDate(closedAt)) : null,
      lostReason,
      lostAt: lostReason ? closedAt : null,
      archivedAt,
      createdAt,
      updatedAt,
    });
  });

  if (leads.length !== LEAD_COUNT)
    throw new Error(`Expected ${LEAD_COUNT} leads, built ${leads.length}`);

  await tx.lead.createMany({ data: leads });
  await tx.note.createMany({ data: notes });
  await tx.leadProperty.createMany({ data: links });
  await tx.followUp.createMany({ data: followUps });
  await tx.siteVisit.createMany({ data: visits });
  await tx.activity.createMany({ data: activities });
  await tx.counter.createMany({
    data: [
      { name: "lead", value: leads.length },
      { name: "property", value: properties.length },
    ],
  });

  // Written last: anything with a later updatedAt was changed by a person (see reset).
  const seededAt = new Date();
  await tx.agencySettings.create({
    data: {
      id: "default",
      agencyName: "UrbanNest Properties",
      email: "hello@urbannest.example.com",
      phone: phoneNumber(9999),
      address: "Fictional Plaza, Gachibowli, Hyderabad",
      demoSeededAt: seededAt,
      createdAt: seededAt,
      updatedAt: seededAt,
    },
  });
}
