import { NextResponse } from "next/server";
import { FIREBASE_SESSION_COOKIE } from "@/lib/firebase/config";
import { getAuthorizedAdmin, getFirebaseAdminAuth } from "@/lib/firebase/server";
import { LOCAL_ADMIN_COOKIE } from "@/lib/local-auth";

export async function POST() {
  const admin = await getAuthorizedAdmin();
  if (admin?.authMode === "firebase") {
    const auth = getFirebaseAdminAuth();
    if (auth) {
      try {
        await auth.revokeRefreshTokens(admin.userId);
      } catch {
        // Ignore revocation failures during signout
      }
    }
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(FIREBASE_SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  response.cookies.set(LOCAL_ADMIN_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}
