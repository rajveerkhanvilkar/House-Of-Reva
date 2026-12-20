import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getAuthorizedAdmin } from "@/lib/firebase/server";
import { addStaticPhoto, listStaticPhotos, removeStaticPhoto } from "@/lib/site-media";

export async function GET() {
  const admin = await getAuthorizedAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  return NextResponse.json({ photos: await listStaticPhotos() });
}

export async function POST(request: NextRequest) {
  const admin = await getAuthorizedAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  let body: { title?: unknown; image_url?: unknown; image_path?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const title = typeof body.title === "string" ? body.title.trim() : "Atelier Static Photo";
  const imageUrl = typeof body.image_url === "string" ? body.image_url.trim() : "";
  const imagePath = typeof body.image_path === "string" ? body.image_path.trim() : null;

  if (!imageUrl || (!imageUrl.startsWith("/") && !imageUrl.startsWith("http"))) {
    return NextResponse.json({ error: "Valid uploaded image URL is required." }, { status: 400 });
  }

  const photo = await addStaticPhoto({ title, image_url: imageUrl, image_path: imagePath });
  revalidatePath("/admin");

  return NextResponse.json({ photo }, { status: 201 });
}

export async function DELETE(request: NextRequest) {
  const admin = await getAuthorizedAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const id = request.nextUrl.searchParams.get("id")?.trim();
  if (!id) {
    return NextResponse.json({ error: "Photo ID is required." }, { status: 400 });
  }

  const removed = await removeStaticPhoto(id);
  if (!removed) {
    return NextResponse.json({ error: "Photo not found." }, { status: 404 });
  }

  revalidatePath("/");
  revalidatePath("/admin");

  return NextResponse.json({ ok: true });
}
