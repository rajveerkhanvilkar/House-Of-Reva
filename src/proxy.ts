import { NextResponse, type NextRequest } from "next/server";
import { FIREBASE_SESSION_COOKIE } from "@/lib/firebase/config";
import { LOCAL_ADMIN_COOKIE, verifyLocalSessionToken } from "@/lib/local-auth";

function looksLikeJwtCookie(token: string | undefined): boolean {
  if (!token || token.length < 40) return false;
  const parts = token.split(".");
  return parts.length === 3 && parts.every((p) => p.length > 0);
}

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const isLoginRoute = pathname === "/admin/login";
  const isProtectedAdminRoute = pathname.startsWith("/admin") && !isLoginRoute;

  if (!isProtectedAdminRoute) {
    return NextResponse.next();
  }

  const firebaseSession = request.cookies.get(FIREBASE_SESSION_COOKIE)?.value;
  if (looksLikeJwtCookie(firebaseSession)) {
    // Cryptographic signature & revocation check runs via Firebase Admin SDK in /admin/page.tsx
    return NextResponse.next();
  }

  const localToken = request.cookies.get(LOCAL_ADMIN_COOKIE)?.value;
  if (verifyLocalSessionToken(localToken)) {
    return NextResponse.next();
  }

  return NextResponse.redirect(new URL("/admin/login", request.url));
}

export const config = {
  matcher: ["/admin/:path*"],
};
