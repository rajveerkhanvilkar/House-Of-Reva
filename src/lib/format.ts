const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const inrDecimalFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Format a numeric INR price cleanly using Indian numbering system (e.g. ₹48,500). */
export function formatInr(amount: number): string {
  if (!Number.isFinite(amount)) return "₹0";
  const rounded = Math.round(amount * 100) / 100;
  if (Number.isInteger(rounded)) {
    return inrFormatter.format(rounded);
  }
  return inrDecimalFormatter.format(rounded);
}

/** Parse optional numeric MRP cleanly from Firestore/JSON payloads. */
export function parseOptionalMrp(raw: unknown): number | null {
  if (typeof raw === "number") {
    return Number.isFinite(raw) && raw > 0 ? Math.round(raw * 100) / 100 : null;
  }
  if (typeof raw === "string" && raw.trim() !== "") {
    const parsed = Number(raw.replace(/,/g, "").trim());
    return Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed * 100) / 100 : null;
  }
  return null;
}

/** Compute whole-percent discount when original MRP exceeds selling price. */
export function getDiscountPercent(price: number, mrp?: number | null): number | null {
  if (typeof mrp !== "number" || !Number.isFinite(mrp) || !Number.isFinite(price)) {
    return null;
  }
  if (mrp <= price || price <= 0) return null;
  const pct = Math.round(((mrp - price) / mrp) * 100);
  return pct > 0 ? pct : null;
}

/** Format an ISO timestamp as a concise luxury editorial date. */
export function formatEditorialDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}
