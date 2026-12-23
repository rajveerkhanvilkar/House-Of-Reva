import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { PRODUCTS_COLLECTION } from "@/lib/firebase/config";
import { getAuthorizedAdmin, getFirebaseAdminDb } from "@/lib/firebase/server";
import {
  deleteLocalProduct,
  getLocalProductById,
  removeLocalUpload,
  updateLocalProduct,
} from "@/lib/local-store";
import { removeMediaAsset } from "@/lib/site-media";
import { validateProductInput } from "@/lib/validation";
import type { Product } from "@/types/product";

const VALID_PRODUCT_ID = /^[a-zA-Z0-9_-]{8,128}$/;

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const admin = await getAuthorizedAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const { id } = await context.params;
  if (!VALID_PRODUCT_ID.test(id)) {
    return NextResponse.json({ error: "Invalid product identifier." }, { status: 400 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const db = getFirebaseAdminDb();
  if (db) {
    const docRef = db.collection(PRODUCTS_COLLECTION).doc(id);
    const snap = await docRef.get();
    if (!snap.exists) {
      return NextResponse.json({ error: "Product not found." }, { status: 404 });
    }

    const existing = { id: snap.id, ...(snap.data() as Omit<Product, "id">) };
    const now = new Date().toISOString();
    const keys = Object.keys(body);

    if (keys.length === 1 && keys[0] === "is_published" && typeof body.is_published === "boolean") {
      await docRef.update({ is_published: body.is_published, updated_at: now });
      revalidatePath("/");
      revalidatePath(`/products/${id}`);
      revalidatePath("/admin");
      return NextResponse.json({
        product: { ...existing, is_published: body.is_published, updated_at: now },
      });
    }

    const validation = validateProductInput({
      name: body.name ?? existing.name,
      price: body.price ?? existing.price,
      mrp: body.mrp !== undefined ? body.mrp : existing.mrp ?? null,
      description: body.description ?? existing.description,
      image_url: body.image_url ?? existing.image_url,
      image_path: body.image_path !== undefined ? body.image_path : existing.image_path,
      category: body.category ?? existing.category,
      is_published: body.is_published ?? existing.is_published,
    });

    if (!validation.ok) {
      return NextResponse.json(
        { error: validation.error, fieldErrors: validation.fieldErrors },
        { status: 400 },
      );
    }

    const updated: Product = {
      id,
      name: validation.data.name,
      price: validation.data.price,
      mrp: validation.data.mrp ?? null,
      description: validation.data.description,
      image_url: validation.data.image_url,
      image_path: validation.data.image_path ?? null,
      category: validation.data.category,
      is_published: validation.data.is_published,
      created_at: existing.created_at || now,
      updated_at: now,
    };

    await docRef.set(updated, { merge: true });

    if (existing.image_path && existing.image_path !== updated.image_path) {
      await removeMediaAsset(existing.image_path);
    }

    revalidatePath("/");
    revalidatePath(`/products/${id}`);
    revalidatePath("/admin");
    return NextResponse.json({ product: updated });
  }

  // Local pre-Firebase product store update
  const localExisting = getLocalProductById(id, false);
  if (!localExisting) {
    return NextResponse.json({ error: "Product not found." }, { status: 404 });
  }

  const keys = Object.keys(body);
  if (keys.length === 1 && keys[0] === "is_published" && typeof body.is_published === "boolean") {
    const res = updateLocalProduct(id, { is_published: body.is_published });
    if (!res) return NextResponse.json({ error: "Product not found." }, { status: 404 });
    revalidatePath("/");
    revalidatePath(`/products/${id}`);
    revalidatePath("/admin");
    return NextResponse.json({ product: res.product });
  }

  const validation = validateProductInput({
    name: body.name ?? localExisting.name,
    price: body.price ?? localExisting.price,
    mrp: body.mrp !== undefined ? body.mrp : localExisting.mrp ?? null,
    description: body.description ?? localExisting.description,
    image_url: body.image_url ?? localExisting.image_url,
    image_path: body.image_path !== undefined ? body.image_path : localExisting.image_path,
    category: body.category ?? localExisting.category,
    is_published: body.is_published ?? localExisting.is_published,
  });

  if (!validation.ok) {
    return NextResponse.json(
      { error: validation.error, fieldErrors: validation.fieldErrors },
      { status: 400 },
    );
  }

  const updated = updateLocalProduct(id, validation.data);
  if (!updated) return NextResponse.json({ error: "Product not found." }, { status: 404 });

  if (updated.previousImagePath && updated.previousImagePath !== validation.data.image_path) {
    removeLocalUpload(updated.previousImagePath);
  }

  revalidatePath("/");
  revalidatePath(`/products/${id}`);
  revalidatePath("/admin");
  return NextResponse.json({ product: updated.product });
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const admin = await getAuthorizedAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const { id } = await context.params;
  if (!VALID_PRODUCT_ID.test(id)) {
    return NextResponse.json({ error: "Invalid product identifier." }, { status: 400 });
  }

  const db = getFirebaseAdminDb();
  if (db) {
    const docRef = db.collection(PRODUCTS_COLLECTION).doc(id);
    const snap = await docRef.get();
    if (!snap.exists) {
      return NextResponse.json({ error: "Product not found." }, { status: 404 });
    }
    const existing = snap.data() as Partial<Product>;
    await docRef.delete();

    if (existing?.image_path) {
      await removeMediaAsset(existing.image_path);
    }

    revalidatePath("/");
    revalidatePath(`/products/${id}`);
    revalidatePath("/admin");
    return NextResponse.json({ ok: true });
  }

  const localRemoved = deleteLocalProduct(id);
  if (!localRemoved) {
    return NextResponse.json({ error: "Product not found." }, { status: 404 });
  }

  removeLocalUpload(localRemoved.image_path);
  revalidatePath("/");
  revalidatePath(`/products/${id}`);
  revalidatePath("/admin");
  return NextResponse.json({ ok: true });
}
