import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getAuthorizedAdmin } from "@/lib/firebase/server";
import {
  SITE_MEDIA_SLOTS,
  type SiteMediaSlotKey,
  getSiteMediaState,
  setSiteMediaSlot,
} from "@/lib/site-media";

const VALID_SLOT_KEYS = new Set<SiteMediaSlotKey>(SITE_MEDIA_SLOTS.map((s) => s.key));

export async function GET() {
  const admin = await getAuthorizedAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  return NextResponse.json(await getSiteMediaState());
}

export async function PATCH(request: NextRequest) {
  const admin = await getAuthorizedAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  let body: { slot?: unknown; image_url?: unknown; image_path?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const slot = typeof body.slot === "string" ? (body.slot as SiteMediaSlotKey) : null;
  if (!slot || !VALID_SLOT_KEYS.has(slot)) {
    return NextResponse.json({ error: "Invalid landing image slot." }, { status: 400 });
  }

  const imageUrl =
    body.image_url === null
      ? null
      : typeof body.image_url === "string"
        ? body.image_url.trim()
        : null;

  if (imageUrl !== null && !imageUrl.startsWith("/") && !imageUrl.startsWith("http")) {
    return NextResponse.json({ error: "Invalid image URL format." }, { status: 400 });
  }

  const imagePath = typeof body.image_path === "string" ? body.image_path.trim() : null;
  const state = await setSiteMediaSlot(slot, imageUrl, imagePath);

  revalidatePath("/");
  revalidatePath("/admin");
  revalidatePath("/admin/login");

  return NextResponse.json(state);
}
