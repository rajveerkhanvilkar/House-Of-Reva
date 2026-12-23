import type { Product, ProductImageItem } from "@/types/product";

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

/** Parse optional discount percentage (0..99). */
export function parseOptionalDiscount(raw: unknown): number | null {
  if (typeof raw === "number") {
    return Number.isFinite(raw) && raw > 0 && raw < 100 ? Math.round(raw) : null;
  }
  if (typeof raw === "string" && raw.trim() !== "") {
    const parsed = Number(raw.replace(/%|,/g, "").trim());
    return Number.isFinite(parsed) && parsed > 0 && parsed < 100 ? Math.round(parsed) : null;
  }
  return null;
}

/** Compute whole-percent discount when original MRP exceeds selling price, or return explicit discount. */
export function getDiscountPercent(
  price: number,
  mrp?: number | null,
  explicitDiscount?: number | null,
): number | null {
  if (typeof mrp === "number" && Number.isFinite(mrp) && Number.isFinite(price) && mrp > price && price > 0) {
    const pct = Math.round(((mrp - price) / mrp) * 100);
    if (pct > 0 && pct < 100) return pct;
  }
  if (
    typeof explicitDiscount === "number" &&
    Number.isFinite(explicitDiscount) &&
    explicitDiscount > 0 &&
    explicitDiscount < 100
  ) {
    return Math.round(explicitDiscount);
  }
  return null;
}

/** Normalize up to 4 sequential product photographs with clean fallback to single `image_url`. */
export function normalizeProductImages(
  rawImages: unknown,
  fallbackUrl?: unknown,
  fallbackPath?: unknown,
): ProductImageItem[] {
  const list: ProductImageItem[] = [];
  const seen = new Set<string>();

  if (Array.isArray(rawImages)) {
    for (const entry of rawImages) {
      if (list.length >= 4) break;
      if (typeof entry === "string") {
        const cleanUrl = entry.trim();
        if (cleanUrl && !seen.has(cleanUrl)) {
          seen.add(cleanUrl);
          list.push({ url: cleanUrl, path: null });
        }
      } else if (entry && typeof entry === "object") {
        const row = entry as Record<string, unknown>;
        const cleanUrl = typeof row.url === "string" ? row.url.trim() : "";
        const cleanPath =
          typeof row.path === "string" && row.path.trim().length > 0 ? row.path.trim() : null;
        if (cleanUrl && !seen.has(cleanUrl)) {
          seen.add(cleanUrl);
          list.push({ url: cleanUrl, path: cleanPath });
        }
      }
    }
  }

  const fbUrl = typeof fallbackUrl === "string" ? fallbackUrl.trim() : "";
  const fbPath =
    typeof fallbackPath === "string" && fallbackPath.trim().length > 0 ? fallbackPath.trim() : null;

  if (list.length === 0 && fbUrl) {
    list.push({ url: fbUrl, path: fbPath });
  }

  return list.slice(0, 4);
}

/** Get ordered display image list (1..4 items) for any product object. */
export function getProductImages(
  product: Pick<Product, "image_url" | "image_path" | "images">,
): ProductImageItem[] {
  return normalizeProductImages(product.images, product.image_url, product.image_path);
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
