import { NextResponse } from "next/server";
import { SITE_CONFIG_COLLECTION, SITE_COPY_DOC, getFirebaseEnvDiagnostics } from "@/lib/firebase/config";
import {
  getFirebaseAdminAuth,
  getFirebaseAdminDb,
  getFirebaseAdminInitError,
} from "@/lib/firebase/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const env = getFirebaseEnvDiagnostics();
  let firestoreOk = false;
  let firestoreError: string | null = null;
  let adminDbAvailable = false;
  let adminAuthAvailable = false;

  try {
    adminAuthAvailable = getFirebaseAdminAuth() !== null;
    const db = getFirebaseAdminDb();
    adminDbAvailable = db !== null;
    if (db) {
      await db.collection(SITE_CONFIG_COLLECTION).doc(SITE_COPY_DOC).get();
      firestoreOk = true;
    }
  } catch (err) {
    firestoreError = err instanceof Error ? err.message : "Unknown Firestore error";
  }

  return NextResponse.json({
    ok: true,
    nodeVersion: process.version,
    env,
    adminAuthAvailable,
    adminDbAvailable,
    adminInitError: getFirebaseAdminInitError(),
    firestoreOk,
    firestoreError,
  });
}
