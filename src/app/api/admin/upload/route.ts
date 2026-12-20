import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { MEDIA_ASSETS_COLLECTION } from "@/lib/firebase/config";
import {
  getAuthorizedAdmin,
  getFirebaseAdminBucket,
  getFirebaseAdminDb,
} from "@/lib/firebase/server";
import { saveLocalUpload } from "@/lib/local-store";
import { validateImageFile } from "@/lib/validation";
import { checkRateLimit } from "@/lib/rate-limit";

function detectImageExtension(bytes: Uint8Array): "jpg" | "png" | "webp" | null {
  if (bytes.length < 12) return null;
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "jpg";
  }
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return "png";
  }
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "webp";
  }
  return null;
}

export async function POST(request: NextRequest) {
  const admin = await getAuthorizedAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const rate = checkRateLimit(`upload:${admin.userId}`, {
    windowMs: 5 * 60 * 1000,
    maxRequests: 40,
  });
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Upload rate limit reached. Try again in ${rate.retryAfterSeconds}s.` },
      { status: 429 },
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Expected multipart form upload." }, { status: 400 });
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No image file provided." }, { status: 400 });
  }

  const validationError = validateImageFile(file);
  if (validationError) {
    return NextResponse.json({ error: validationError }, { status: 400 });
  }

  const arrayBuffer = await file.arrayBuffer();
  const uint8 = new Uint8Array(arrayBuffer);
  const detectedExt = detectImageExtension(uint8);

  if (!detectedExt) {
    return NextResponse.json(
      { error: "File contents do not match a valid JPG, PNG, or WEBP image." },
      { status: 400 },
    );
  }

  const contentTypeMap = {
    jpg: "image/jpeg",
    png: "image/png",
    webp: "image/webp",
  } as const;

  // Upload to Firebase Storage when configured
  const bucket = getFirebaseAdminBucket();
  if (bucket) {
    try {
      const objectPath = `media/${Date.now()}-${crypto.randomUUID()}.${detectedExt}`;
      const downloadToken = crypto.randomUUID();
      const fileRef = bucket.file(objectPath);

      await fileRef.save(Buffer.from(uint8), {
        resumable: false,
        metadata: {
          contentType: contentTypeMap[detectedExt],
          cacheControl: "public, max-age=31536000",
          metadata: {
            firebaseStorageDownloadTokens: downloadToken,
          },
        },
      });

      const publicUrl = `https://firebasestorage.googleapis.com/v0/b/${encodeURIComponent(
        bucket.name,
      )}/o/${encodeURIComponent(objectPath)}?alt=media&token=${downloadToken}`;

      return NextResponse.json({
        imageUrl: publicUrl,
        imagePath: objectPath,
      });
    } catch {
      // Fall through to Firestore / local storage when Firebase Storage isn't activated on Spark plan
    }
  }

  // Persistent Cloud Firestore binary storage (works on Vercel Hobby + Firebase $0 Spark plan)
  const db = getFirebaseAdminDb();
  if (db && uint8.byteLength <= 720 * 1024) {
    try {
      const filename = `${Date.now()}-${crypto.randomUUID()}.${detectedExt}`;
      await db.collection(MEDIA_ASSETS_COLLECTION).doc(filename).set({
        dataBase64: Buffer.from(uint8).toString("base64"),
        contentType: contentTypeMap[detectedExt],
        created_at: new Date().toISOString(),
      });
      return NextResponse.json({
        imageUrl: `/api/uploads/${filename}`,
        imagePath: `firestore:${filename}`,
      });
    } catch {
      // Fall through to local store if unreachable
    }
  }

  const localResult = saveLocalUpload(uint8, detectedExt);
  return NextResponse.json(localResult);
}
