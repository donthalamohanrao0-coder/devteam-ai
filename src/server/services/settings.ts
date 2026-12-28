import {
  leadSourceCreateSchema,
  leadSourceUpdateSchema,
  settingsUpdateSchema,
  type LeadSourceCreateInput,
  type LeadSourceUpdateInput,
  type SettingsUpdateInput,
} from "@/lib/validation/admin";
import type { AgencySettings, LeadSource } from "@/types/entities";
import { db } from "../db";
import { invalid, notFound } from "../lib/errors";
import { parse } from "../lib/http";

const DEFAULTS = {
  agencyName: "UrbanNest Properties",
  email: "hello@example.com",
  phone: "+91 60000 00000",
  address: "Hyderabad, Telangana",
};

async function readSettings(data: Parameters<typeof db.agencySettings.update>[0]["data"] = {}) {
  const row = await db.agencySettings.upsert({
    where: { id: "default" },
    create: { id: "default", ...DEFAULTS },
    update: data,
  });
  const settings: AgencySettings = {
    agencyName: row.agencyName,
    email: row.email,
    phone: row.phone,
    address: row.address,
    currency: "INR",
    timezone: "Asia/Kolkata",
    pageSize: row.pageSize,
    currencyStyle: row.currencyStyle,
    updatedAt: row.updatedAt.toISOString(),
  };
  return settings;
}

export const getSettings = () => readSettings();

export async function updateSettings(input: SettingsUpdateInput) {
  const data = parse(settingsUpdateSchema, input);
  await readSettings();
  return readSettings(data);
}

const sourceInclude = { _count: { select: { leads: true } } } as const;

function toSource(row: {
  id: string;
  name: string;
  isActive: boolean;
  sortOrder: number;
  _count: { leads: number };
}): LeadSource {
  return {
    id: row.id,
    name: row.name,
    isActive: row.isActive,
    sortOrder: row.sortOrder,
    leadCount: row._count.leads,
  };
}

export async function listLeadSources() {
  const rows = await db.leadSource.findMany({
    include: sourceInclude,
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });
  return rows.map(toSource);
}

async function assertNameFree(name: string, exceptId?: string): Promise<void> {
  const all = await db.leadSource.findMany({ select: { id: true, name: true } });
  const taken = all.some(
    (source) => source.id !== exceptId && source.name.toLowerCase() === name.toLowerCase(),
  );
  if (taken) throw invalid({ name: "A lead source with this name already exists" });
}

export async function createLeadSource(input: LeadSourceCreateInput) {
  const data = parse(leadSourceCreateSchema, input);
  await assertNameFree(data.name);
  const last = await db.leadSource.aggregate({ _max: { sortOrder: true } });
  return toSource(
    await db.leadSource.create({
      data: { ...data, sortOrder: (last._max.sortOrder ?? 0) + 1 },
      include: sourceInclude,
    }),
  );
}

export async function updateLeadSource(id: string, input: LeadSourceUpdateInput) {
  const data = parse(leadSourceUpdateSchema, input);
  if (!(await db.leadSource.findUnique({ where: { id } }))) throw notFound("Lead source");
  if (data.name) await assertNameFree(data.name, id);
  return toSource(await db.leadSource.update({ where: { id }, data, include: sourceInclude }));
}
