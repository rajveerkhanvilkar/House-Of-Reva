import path from "node:path";
import { NextResponse } from "next/server";
import { MEDIA_ASSETS_COLLECTION } from "@/lib/firebase/config";
import { getFirebaseAdminDb } from "@/lib/firebase/server";
import { readLocalUploadFile } from "@/lib/local-store";

export async function GET(
  _request: Request,
  context: { params: Promise<{ filename: string }> },
) {
  const { filename } = await context.params;
  const safeName = path.basename(filename);
  if (safeName !== filename || !/^[a-zA-Z0-9._-]+$/.test(safeName)) {
    return new NextResponse("Not found", { status: 404 });
  }

  try {
    const file = readLocalUploadFile(safeName);
    if (file) {
      return new NextResponse(new Uint8Array(file.buffer), {
        status: 200,
        headers: {
          "Content-Type": file.contentType,
          "Cache-Control": "public, max-age=31536000, immutable",
        },
      });
    }
  } catch {
    // Fallback to Firestore
  }

  try {
    const db = getFirebaseAdminDb();
    if (db) {
      const snap = await db.collection(MEDIA_ASSETS_COLLECTION).doc(safeName).get();
      if (snap.exists) {
        const data = snap.data() as { dataBase64?: string; contentType?: string } | undefined;
        if (data?.dataBase64) {
          const buffer = Buffer.from(data.dataBase64, "base64");
          return new NextResponse(new Uint8Array(buffer), {
            status: 200,
            headers: {
              "Content-Type": data.contentType || "image/jpeg",
              "Cache-Control": "public, max-age=31536000, immutable",
            },
          });
        }
      }
    }
  } catch {
    // Fall through to 404
  }

  return new NextResponse("Not found", { status: 404 });
}
