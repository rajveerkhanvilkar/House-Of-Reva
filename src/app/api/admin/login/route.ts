import { NextRequest, NextResponse } from "next/server";
import {
  FIREBASE_SESSION_COOKIE,
  getFirebasePublicConfig,
  getFirebaseServerConfig,
} from "@/lib/firebase/config";
import {
  getFirebaseAdminAuth,
  resolveAdminLoginEmail,
  signInFirebasePassword,
  verifyAdminRecord,
} from "@/lib/firebase/server";
import {
  LOCAL_ADMIN_COOKIE,
  createLocalSessionToken,
  isLocalAdminConfigured,
  verifyLocalAdminCredentials,
} from "@/lib/local-auth";
import { checkRateLimit, resetRateLimit } from "@/lib/rate-limit";

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }
  return request.headers.get("x-real-ip") ?? "unknown";
}

function isHttpsRequest(request: NextRequest): boolean {
  const proto = request.headers.get("x-forwarded-proto");
  if (proto) return proto.split(",")[0].trim() === "https";
  return request.nextUrl.protocol === "https:";
}

export async function POST(request: NextRequest) {
  const firebaseReady =
    getFirebaseServerConfig() !== null && getFirebasePublicConfig() !== null;
  const localReady = !firebaseReady && isLocalAdminConfigured();

  if (!firebaseReady && !localReady) {
    return NextResponse.json(
      {
        error:
          "Firebase is not configured yet. Add your House of Reva Firebase keys to .env.local (see docs/FIREBASE_SETUP.md).",
      },
      { status: 503 },
    );
  }

  let body: { email?: unknown; identifier?: unknown; password?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const rawIdentifier =
    typeof body.email === "string"
      ? body.email.trim().toLowerCase()
      : typeof body.identifier === "string"
        ? body.identifier.trim().toLowerCase()
        : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (!rawIdentifier || !password) {
    return NextResponse.json(
      { error: "Please enter both your administrator email/username and password." },
      { status: 400 },
    );
  }

  const ip = getClientIp(request);
  const ipLimit = checkRateLimit(`login:ip:${ip}`, {
    windowMs: 15 * 60 * 1000,
    maxRequests: 25,
    blockDurationMs: 15 * 60 * 1000,
  });
  const accountLimit = checkRateLimit(`login:acct:${ip}:${rawIdentifier}`, {
    windowMs: 15 * 60 * 1000,
    maxRequests: 8,
    blockDurationMs: 15 * 60 * 1000,
  });

  if (!ipLimit.allowed || !accountLimit.allowed) {
    const retryAfter = Math.max(ipLimit.retryAfterSeconds, accountLimit.retryAfterSeconds);
    return NextResponse.json(
      {
        error: `Too many login attempts. Please wait ${retryAfter} seconds before trying again.`,
      },
      {
        status: 429,
        headers: { "Retry-After": String(retryAfter) },
      },
    );
  }

  // 1. Firebase Authentication + Admin Firestore Verification (when configured)
  if (firebaseReady) {
    const resolvedEmail = await resolveAdminLoginEmail(rawIdentifier);
    if (!resolvedEmail) {
      return NextResponse.json({ error: "Invalid username/email or password." }, { status: 401 });
    }

    const authResult = await signInFirebasePassword(resolvedEmail, password);
    if ("errorCode" in authResult) {
      if (authResult.errorCode.includes("TOO_MANY_ATTEMPTS")) {
        return NextResponse.json(
          { error: "Firebase Auth temporarily locked login due to too many failed tries." },
          { status: 429 },
        );
      }
      return NextResponse.json({ error: "Invalid username/email or password." }, { status: 401 });
    }

    const adminAuth = getFirebaseAdminAuth();
    if (!adminAuth) {
      return NextResponse.json({ error: "Firebase Admin SDK unavailable." }, { status: 503 });
    }

    const expiresInMs = 7 * 24 * 60 * 60 * 1000;
    const [decoded, sessionCookie] = await Promise.all([
      adminAuth.verifyIdToken(authResult.idToken, false),
      adminAuth.createSessionCookie(authResult.idToken, {
        expiresIn: expiresInMs,
      }),
    ]);

    const adminRecord =
      decoded.admin === true
        ? {
            email: String(decoded.email || resolvedEmail).toLowerCase(),
            username: decoded.email ? String(decoded.email).split("@")[0] : null,
            role: "super_admin",
          }
        : await verifyAdminRecord(decoded.uid, decoded.email);

    if (!adminRecord) {
      return NextResponse.json(
        { error: "This account is not authorized as a House of Reva administrator." },
        { status: 403 },
      );
    }

    resetRateLimit(`login:acct:${ip}:${rawIdentifier}`);

    const response = NextResponse.json({
      ok: true,
      admin: {
        email: adminRecord.email,
        username: adminRecord.username,
        role: adminRecord.role,
      },
    });

    response.cookies.set(FIREBASE_SESSION_COOKIE, sessionCookie, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 7 * 24 * 60 * 60,
      secure: isHttpsRequest(request),
    });

    return response;
  }

  // 2. Pre-Firebase local server-only scrypt fallback (never available when Firebase is active)
  const localUser = verifyLocalAdminCredentials(rawIdentifier, password);
  if (!localUser) {
    return NextResponse.json({ error: "Invalid username/email or password." }, { status: 401 });
  }

  const token = createLocalSessionToken(localUser.username, localUser.email);
  resetRateLimit(`login:acct:${ip}:${rawIdentifier}`);

  const response = NextResponse.json({
    ok: true,
    admin: {
      email: localUser.email,
      username: localUser.username,
      role: "super_admin",
    },
  });

  response.cookies.set(LOCAL_ADMIN_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 7 * 24 * 60 * 60,
    secure: isHttpsRequest(request),
  });

  return response;
}
