import { getFirebaseAdminDb } from "@/lib/firebase/server";
import { PRODUCTS_COLLECTION, getFirebasePublicConfig } from "@/lib/firebase/config";
import {
  getDiscountPercent,
  normalizeProductImages,
  parseOptionalDiscount,
  parseOptionalMrp,
} from "@/lib/format";
import { getLocalProductById, listLocalProducts } from "@/lib/local-store";
import type { Product } from "@/types/product";

const VALID_PRODUCT_ID = /^[a-zA-Z0-9_-]{8,128}$/;

function normalizeProduct(id: string, row: Record<string, unknown>): Product {
  const price = Number(row.price ?? 0);
  const mrp = parseOptionalMrp(row.mrp);
  const explicitDiscount = parseOptionalDiscount(row.discount_percent);
  const images = normalizeProductImages(row.images, row.image_url, row.image_path);

  return {
    id,
    name: String(row.name ?? ""),
    price,
    mrp,
    discount_percent: getDiscountPercent(price, mrp, explicitDiscount),
    description: String(row.description ?? ""),
    image_url: images[0]?.url ?? String(row.image_url ?? ""),
    image_path:
      images[0]?.path ?? (typeof row.image_path === "string" ? row.image_path : null),
    images,
    category: String(row.category ?? "Sarees"),
    is_published: Boolean(row.is_published),
    created_at: String(row.created_at ?? new Date().toISOString()),
    updated_at: String(row.updated_at ?? new Date().toISOString()),
  };
}

/**
 * Fetch ONLY published products for the public storefront from Cloud Firestore,
 * falling back cleanly to the local data store before Firebase keys are configured.
 */
export async function fetchPublishedProducts(): Promise<{
  products: Product[];
  configured: boolean;
}> {
  const webConfigured = getFirebasePublicConfig() !== null;

  try {
    const db = getFirebaseAdminDb();
    if (db) {
      const snap = await db
        .collection(PRODUCTS_COLLECTION)
        .where("is_published", "==", true)
        .get();

      const remoteProducts = snap.docs
        .map((docSnap) => normalizeProduct(docSnap.id, docSnap.data()))
        .sort(
          (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
        );

      return {
        products: remoteProducts,
        configured: true,
      };
    }
  } catch {
    const localProducts = listLocalProducts(true);
    return { products: localProducts, configured: webConfigured };
  }

  const localProducts = listLocalProducts(true);
  return { products: localProducts, configured: webConfigured || localProducts.length > 0 };
}

/**
 * Fetch a single published product by ID for `/products/[id]`.
 */
export async function fetchPublishedProductById(id: string): Promise<Product | null> {
  if (!VALID_PRODUCT_ID.test(id)) return null;

  try {
    const db = getFirebaseAdminDb();
    if (db) {
      const docSnap = await db.collection(PRODUCTS_COLLECTION).doc(id).get();
      if (!docSnap.exists) return null;
      const product = normalizeProduct(docSnap.id, docSnap.data() ?? {});
      return product.is_published ? product : null;
    }
  } catch {
    return getLocalProductById(id, true);
  }

  return getLocalProductById(id, true);
}

/**
 * Fetch ALL products (published & drafts) strictly for authorized administrators.
 */
export async function fetchAllAdminProducts(): Promise<Product[]> {
  try {
    const db = getFirebaseAdminDb();
    if (db) {
      const snap = await db.collection(PRODUCTS_COLLECTION).get();
      return snap.docs
        .map((docSnap) => normalizeProduct(docSnap.id, docSnap.data()))
        .sort(
          (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
        );
    }
  } catch {
    return listLocalProducts(false);
  }

  return listLocalProducts(false);
}
