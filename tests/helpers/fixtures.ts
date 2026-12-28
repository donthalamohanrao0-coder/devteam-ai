import { db } from "@/server/db";

export async function baseData() {
  const source = await db.leadSource.create({ data: { name: "Website" } });
  const referral = await db.leadSource.create({ data: { name: "Referral", sortOrder: 1 } });
  const person = (name: string, isActive = true) =>
    db.salesperson.create({
      data: {
        name,
        email: `${name.toLowerCase()}@example.com`,
        phone: "+916000009001",
        jobTitle: "Sales Executive",
        isActive,
      },
    });
  const asha = await person("Asha");
  const bala = await person("Bala");
  const gone = await person("Gone", false);
  const property = (code: string, extra: object = {}) =>
    db.property.create({
      data: {
        code,
        name: `Property ${code}`,
        type: "APARTMENT",
        location: "Kondapur",
        city: "Hyderabad",
        builder: "Test Builder",
        price: 9_000_000,
        areaSqft: 1200,
        description: "",
        ...extra,
      },
    });
  const flat = await property("PR-9001");
  const sold = await property("PR-9002", { status: "SOLD" });
  return { source, referral, asha, bala, gone, flat, sold };
}
export type BaseData = Awaited<ReturnType<typeof baseData>>;
