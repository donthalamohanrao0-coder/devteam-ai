import type { Prisma } from "@/generated/prisma/client";
import {
  propertyCreateSchema,
  propertyUpdateSchema,
  type PropertyCreateInput,
  type PropertyListQuery,
  type PropertyUpdateInput,
} from "@/lib/validation/property";
import type { PropertyDetail } from "@/types/entities";
import { db, nextCode } from "../db";
import { invalidState, notFound } from "../lib/errors";
import { pageMeta, parse } from "../lib/http";
import { leadRefSelect, personSelect, propertyInclude, toLeadRef, toProperty } from "./serialize";

export async function listProperties(query: PropertyListQuery) {
  const and: Prisma.PropertyWhereInput[] = [];
  if (query.archived === "true") and.push({ archivedAt: { not: null } });
  else if (query.archived !== "all") and.push({ archivedAt: null });
  if (query.q) {
    const q = query.q;
    and.push({
      OR: [
        { name: { contains: q } },
        { code: { contains: q } },
        { builder: { contains: q } },
        { location: { contains: q } },
        { city: { contains: q } },
      ],
    });
  }
  if (query.type) and.push({ type: { in: query.type } });
  if (query.status) and.push({ status: { in: query.status } });
  if (query.location) and.push({ location: { contains: query.location } });
  if (query.minPrice !== undefined) and.push({ price: { gte: query.minPrice } });
  if (query.maxPrice !== undefined) and.push({ price: { lte: query.maxPrice } });

  const where = { AND: and };
  const field = query.sort ?? "createdAt";
  const direction = query.order ?? (field === "name" ? "asc" : "desc");
  const [rows, total] = await Promise.all([
    db.property.findMany({
      where,
      include: propertyInclude,
      orderBy: [{ [field]: direction }, { id: "asc" }],
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
    }),
    db.property.count({ where }),
  ]);
  return { items: rows.map(toProperty), meta: pageMeta(query.page, query.pageSize, total) };
}

export async function getProperty(id: string): Promise<PropertyDetail> {
  const row = await db.property.findUnique({ where: { id }, include: propertyInclude });
  if (!row) throw notFound("Property");
  const links = await db.leadProperty.findMany({
    where: { propertyId: id, lead: { archivedAt: null } },
    include: { lead: { select: { ...leadRefSelect, assignedTo: { select: personSelect } } } },
    orderBy: { createdAt: "desc" },
  });
  return {
    ...toProperty(row),
    interestedLeads: links.map(({ lead: { assignedTo, ...lead }, createdAt }) => ({
      ...toLeadRef(lead),
      assignedTo,
      linkedAt: createdAt.toISOString(),
    })),
  };
}

export async function createProperty(input: PropertyCreateInput) {
  const data = parse(propertyCreateSchema, input);
  return db.$transaction(async (tx) => {
    const row = await tx.property.create({
      data: { ...data, code: await nextCode(tx, "property") },
      include: propertyInclude,
    });
    return toProperty(row);
  });
}

export async function updateProperty(id: string, input: PropertyUpdateInput) {
  const data = parse(propertyUpdateSchema, input);
  if (!(await db.property.findUnique({ where: { id } }))) throw notFound("Property");
  return toProperty(await db.property.update({ where: { id }, data, include: propertyInclude }));
}

export async function archiveProperty(id: string) {
  const current = await db.property.findUnique({ where: { id } });
  if (!current) throw notFound("Property");
  if (current.archivedAt) throw invalidState("This property is already archived.");
  return toProperty(
    await db.property.update({
      where: { id },
      data: { archivedAt: new Date() },
      include: propertyInclude,
    }),
  );
}
