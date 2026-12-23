import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type { Product, ProductInput } from "@/types/product";

const DATA_DIR = path.resolve(process.cwd(), ".data");
const PRODUCTS_FILE = path.join(DATA_DIR, "products.json");
const UPLOADS_DIR = path.join(DATA_DIR, "uploads");

function readAll(): Product[] {
  try {
    if (!fs.existsSync(PRODUCTS_FILE)) return [];
    const raw = JSON.parse(fs.readFileSync(PRODUCTS_FILE, "utf8")) as unknown;
    return Array.isArray(raw) ? (raw as Product[]) : [];
  } catch {
    return [];
  }
}

function writeAll(items: Product[]): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(items, null, 2), "utf8");
}

export function listLocalProducts(publishedOnly: boolean): Product[] {
  const items = readAll().sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
  );
  return publishedOnly ? items.filter((p) => p.is_published) : items;
}

export function getLocalProductById(id: string, publishedOnly: boolean): Product | null {
  const found = readAll().find((p) => p.id === id) ?? null;
  if (!found) return null;
  if (publishedOnly && !found.is_published) return null;
  return found;
}

export function createLocalProduct(input: ProductInput): Product {
  const now = new Date().toISOString();
  const product: Product = {
    id: crypto.randomUUID(),
    name: input.name,
    price: input.price,
    mrp: input.mrp ?? null,
    discount_percent: input.discount_percent ?? null,
    description: input.description,
    image_url: input.image_url,
    image_path: input.image_path ?? null,
    images: input.images ?? [{ url: input.image_url, path: input.image_path ?? null }],
    category: input.category,
    is_published: input.is_published,
    created_at: now,
    updated_at: now,
  };
  const all = readAll();
  all.unshift(product);
  writeAll(all);
  return product;
}

export function updateLocalProduct(
  id: string,
  patch: Partial<ProductInput>,
): { product: Product; removedImagePaths: string[] } | null {
  const all = readAll();
  const idx = all.findIndex((p) => p.id === id);
  if (idx === -1) return null;

  const existing = all[idx];
  const updated: Product = {
    ...existing,
    ...patch,
    updated_at: new Date().toISOString(),
  };
  all[idx] = updated;
  writeAll(all);

  const nextPaths = new Set(
    (updated.images ?? [{ url: updated.image_url, path: updated.image_path }])
      .map((item) => item.path)
      .filter((p): p is string => Boolean(p)),
  );
  if (updated.image_path) nextPaths.add(updated.image_path);

  const oldPaths = new Set(
    (existing.images ?? [{ url: existing.image_url, path: existing.image_path }])
      .map((item) => item.path)
      .filter((p): p is string => Boolean(p)),
  );
  if (existing.image_path) oldPaths.add(existing.image_path);

  const removedImagePaths = Array.from(oldPaths).filter((p) => !nextPaths.has(p));

  return {
    product: updated,
    removedImagePaths,
  };
}

export function deleteLocalProduct(id: string): Product | null {
  const all = readAll();
  const idx = all.findIndex((p) => p.id === id);
  if (idx === -1) return null;
  const [removed] = all.splice(idx, 1);
  writeAll(all);
  return removed;
}

export function saveLocalUpload(bytes: Uint8Array, ext: "jpg" | "png" | "webp"): {
  imageUrl: string;
  imagePath: string;
} {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  const filename = `${Date.now()}-${crypto.randomUUID()}.${ext}`;
  const fullPath = path.join(UPLOADS_DIR, filename);
  fs.writeFileSync(fullPath, bytes);
  return {
    imageUrl: `/api/uploads/${filename}`,
    imagePath: `local:${filename}`,
  };
}

export function removeLocalUpload(imagePath: string | null | undefined): void {
  if (!imagePath || !imagePath.startsWith("local:")) return;
  const filename = path.basename(imagePath.slice("local:".length));
  const fullPath = path.join(UPLOADS_DIR, filename);
  try {
    if (fs.existsSync(fullPath)) {
      fs.unlinkSync(fullPath);
    }
  } catch {
    // Ignore file cleanup errors
  }
}

export function readLocalUploadFile(filename: string): { buffer: Buffer; contentType: string } | null {
  const safe = path.basename(filename);
  if (safe !== filename || !/^[a-zA-Z0-9._-]+$/.test(safe)) {
    return null;
  }
  const fullPath = path.join(UPLOADS_DIR, safe);
  if (!fs.existsSync(fullPath)) return null;

  const ext = safe.split(".").pop()?.toLowerCase();
  const contentType =
    ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg";
  return {
    buffer: fs.readFileSync(fullPath),
    contentType,
  };
}
