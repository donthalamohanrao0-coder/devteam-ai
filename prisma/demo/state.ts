/** Checks that protect real data from being seeded over or reset. */
import type { Prisma } from "@/generated/prisma/client";

export async function countRecords(tx: Prisma.TransactionClient) {
  return {
    Salesperson: await tx.salesperson.count(),
    LeadSource: await tx.leadSource.count(),
    Lead: await tx.lead.count(),
    Property: await tx.property.count(),
    LeadProperty: await tx.leadProperty.count(),
    FollowUp: await tx.followUp.count(),
    SiteVisit: await tx.siteVisit.count(),
    Activity: await tx.activity.count(),
    Note: await tx.note.count(),
    AgencySettings: await tx.agencySettings.count(),
  };
}

export async function isEmpty(tx: Prisma.TransactionClient): Promise<boolean> {
  return Object.values(await countRecords(tx)).every((count) => count === 0);
}

/** Records created or updated after the demo seed finished. */
export async function countChangesSince(
  tx: Prisma.TransactionClient,
  since: Date,
): Promise<number> {
  const where = { updatedAt: { gt: since } };
  const counts = [
    await tx.salesperson.count({ where }),
    await tx.leadSource.count({ where }),
    await tx.lead.count({ where }),
    await tx.property.count({ where }),
    await tx.leadProperty.count({ where }),
    await tx.followUp.count({ where }),
    await tx.siteVisit.count({ where }),
    await tx.activity.count({ where }),
    await tx.note.count({ where }),
    await tx.agencySettings.count({ where }),
  ];
  return counts.reduce((sum, count) => sum + count, 0);
}

export async function clearAll(tx: Prisma.TransactionClient): Promise<void> {
  // Children first, because sources, properties and salespeople use Restrict.
  await tx.activity.deleteMany();
  await tx.note.deleteMany();
  await tx.followUp.deleteMany();
  await tx.siteVisit.deleteMany();
  await tx.leadProperty.deleteMany();
  await tx.lead.deleteMany();
  await tx.property.deleteMany();
  await tx.salesperson.deleteMany();
  await tx.leadSource.deleteMany();
  await tx.counter.deleteMany();
  await tx.agencySettings.deleteMany();
}
