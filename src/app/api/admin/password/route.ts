import { NextRequest, NextResponse } from "next/server";
import { FIREBASE_SESSION_COOKIE } from "@/lib/firebase/config";
import {
  getAuthorizedAdmin,
  getFirebaseAdminAuth,
  signInFirebasePassword,
} from "@/lib/firebase/server";
import { updateLocalAdminPassword, verifyLocalAdminCredentials } from "@/lib/local-auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { evaluatePasswordStrength } from "@/lib/validation";

function isHttpsRequest(request: NextRequest): boolean {
  const proto = request.headers.get("x-forwarded-proto");
  if (proto) return proto.split(",")[0].trim() === "https";
  return request.nextUrl.protocol === "https:";
}

export async function POST(request: NextRequest) {
  const admin = await getAuthorizedAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const rate = checkRateLimit(`pw:${admin.userId}`, {
    windowMs: 15 * 60 * 1000,
    maxRequests: 6,
    blockDurationMs: 15 * 60 * 1000,
  });
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Too many password change attempts. Retry in ${rate.retryAfterSeconds}s.` },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } },
    );
  }

  let body: {
    currentPassword?: unknown;
    newPassword?: unknown;
    confirmPassword?: unknown;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const currentPassword = typeof body.currentPassword === "string" ? body.currentPassword : "";
  const newPassword = typeof body.newPassword === "string" ? body.newPassword : "";
  const confirmPassword = typeof body.confirmPassword === "string" ? body.confirmPassword : "";

  if (!currentPassword || !newPassword || !confirmPassword) {
    return NextResponse.json({ error: "All password fields are required." }, { status: 400 });
  }
  if (newPassword !== confirmPassword) {
    return NextResponse.json({ error: "New password and confirmation do not match." }, { status: 400 });
  }
  if (currentPassword === newPassword) {
    return NextResponse.json(
      { error: "New password must be different from your current password." },
      { status: 400 },
    );
  }

  const strength = evaluatePasswordStrength(newPassword);
  if (newPassword.length < 10 || strength.score < 2) {
    return NextResponse.json(
      {
        error:
          "Password must be at least 10 characters and include mixed case letters, a number, or a symbol.",
      },
      { status: 400 },
    );
  }

  if (admin.authMode === "local") {
    const verified = verifyLocalAdminCredentials(admin.username || admin.email, currentPassword);
    if (!verified) {
      return NextResponse.json({ error: "Current password is incorrect." }, { status: 403 });
    }
    updateLocalAdminPassword(newPassword);
    return NextResponse.json({ ok: true, message: "Administrator password updated securely." });
  }

  const adminAuth = getFirebaseAdminAuth();
  if (!adminAuth) {
    return NextResponse.json({ error: "Firebase Admin SDK is not configured." }, { status: 503 });
  }

  // Re-verify existing Firebase password before modifying Firebase Auth user credentials
  const verifiedSignIn = await signInFirebasePassword(admin.email, currentPassword);
  if ("errorCode" in verifiedSignIn) {
    return NextResponse.json({ error: "Current password is incorrect." }, { status: 403 });
  }

  try {
    await adminAuth.updateUser(admin.userId, { password: newPassword });
    await adminAuth.revokeRefreshTokens(admin.userId);

    // Re-mint a fresh Firebase session cookie so the admin remains signed in smoothly
    const freshSignIn = await signInFirebasePassword(admin.email, newPassword);
    const response = NextResponse.json({
      ok: true,
      message: "Firebase administrator password updated securely.",
    });

    if (!("errorCode" in freshSignIn)) {
      const freshCookie = await adminAuth.createSessionCookie(freshSignIn.idToken, {
        expiresIn: 7 * 24 * 60 * 60 * 1000,
      });
      response.cookies.set(FIREBASE_SESSION_COOKIE, freshCookie, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 7 * 24 * 60 * 60,
        secure: isHttpsRequest(request),
      });
    }

    return response;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Unable to update Firebase password." },
      { status: 400 },
    );
  }
}
