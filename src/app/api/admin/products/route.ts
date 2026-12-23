import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { PRODUCTS_COLLECTION } from "@/lib/firebase/config";
import { getAuthorizedAdmin, getFirebaseAdminDb } from "@/lib/firebase/server";
import { fetchAllAdminProducts } from "@/lib/products";
import { createLocalProduct } from "@/lib/local-store";
import { validateProductInput } from "@/lib/validation";
import { checkRateLimit } from "@/lib/rate-limit";
import type { Product } from "@/types/product";

export async function GET() {
  const admin = await getAuthorizedAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const products = await fetchAllAdminProducts();
  return NextResponse.json({ products });
}

export async function POST(request: NextRequest) {
  const admin = await getAuthorizedAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const rate = checkRateLimit(`prod-write:${admin.userId}`, {
    windowMs: 60 * 1000,
    maxRequests: 40,
  });
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded. Please wait briefly." },
      { status: 429 },
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const validation = validateProductInput(body);
  if (!validation.ok) {
    return NextResponse.json(
      { error: validation.error, fieldErrors: validation.fieldErrors },
      { status: 400 },
    );
  }

  const db = getFirebaseAdminDb();
  if (db) {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    const product: Product = {
      id,
      name: validation.data.name,
      price: validation.data.price,
      mrp: validation.data.mrp ?? null,
      discount_percent: validation.data.discount_percent ?? null,
      description: validation.data.description,
      image_url: validation.data.image_url,
      image_path: validation.data.image_path ?? null,
      images: validation.data.images ?? [
        { url: validation.data.image_url, path: validation.data.image_path ?? null },
      ],
      category: validation.data.category,
      is_published: validation.data.is_published,
      created_at: now,
      updated_at: now,
    };

    await db.collection(PRODUCTS_COLLECTION).doc(id).set(product);
    revalidatePath("/");
    revalidatePath("/admin");
    return NextResponse.json({ product }, { status: 201 });
  }

  const localProduct = createLocalProduct(validation.data);
  revalidatePath("/");
  revalidatePath("/admin");
  return NextResponse.json({ product: localProduct }, { status: 201 });
}
