/** Rupee formatting. All amounts are whole rupees. */
const full = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});
const short = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });

export type RupeeStyle = "compact" | "full";

const CRORE = 10_000_000;
const LAKH = 100_000;

export function formatRupees(amount: number | null | undefined, style: RupeeStyle = "compact") {
  if (amount === null || amount === undefined) return "—";
  if (style === "compact") {
    const abs = Math.abs(amount);
    if (abs >= CRORE) return `₹${short.format(amount / CRORE)} Cr`;
    if (abs >= LAKH) return `₹${short.format(amount / LAKH)} L`;
  }
  return full.format(amount);
}

export function formatBudget(
  min: number | null | undefined,
  max: number | null | undefined,
  style: RupeeStyle = "compact",
) {
  const hasMin = min !== null && min !== undefined;
  const hasMax = max !== null && max !== undefined;
  if (hasMin && hasMax) return `${formatRupees(min, style)} – ${formatRupees(max, style)}`;
  if (hasMax) return `Up to ${formatRupees(max, style)}`;
  if (hasMin) return `From ${formatRupees(min, style)}`;
  return "Not specified";
}
