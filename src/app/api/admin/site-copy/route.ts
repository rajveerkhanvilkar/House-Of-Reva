import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getAuthorizedAdmin } from "@/lib/firebase/server";
import {
  getSiteCopyState,
  resetAllSiteCopy,
  updateSiteCopyValues,
} from "@/lib/site-copy";

export async function GET() {
  const admin = await getAuthorizedAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  return NextResponse.json(await getSiteCopyState());
}

export async function PATCH(request: NextRequest) {
  const admin = await getAuthorizedAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  let body: { values?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  if (!body.values || typeof body.values !== "object" || Array.isArray(body.values)) {
    return NextResponse.json({ error: "Expected values object." }, { status: 400 });
  }

  const state = await updateSiteCopyValues(body.values as Record<string, unknown>);
  revalidatePath("/");
  revalidatePath("/admin");

  return NextResponse.json(state);
}

export async function DELETE() {
  const admin = await getAuthorizedAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const state = await resetAllSiteCopy();
  revalidatePath("/");
  revalidatePath("/admin");

  return NextResponse.json(state);
}
