import { after, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { FIREBASE_SESSION_COOKIE } from "@/lib/firebase/config";
import { getFirebaseAdminAuth } from "@/lib/firebase/server";
import { LOCAL_ADMIN_COOKIE } from "@/lib/local-auth";

export async function POST() {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get(FIREBASE_SESSION_COOKIE)?.value;

  if (sessionCookie) {
    // Clear client cookies immediately (~2ms) and revoke Firebase refresh tokens in background
    after(async () => {
      try {
        const auth = getFirebaseAdminAuth();
        if (!auth) return;
        const decoded = await auth.verifySessionCookie(sessionCookie, false);
        await auth.revokeRefreshTokens(decoded.uid);
      } catch {
        // Ignore revocation failures during signout
      }
    });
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
