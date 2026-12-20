import { cookies } from "next/headers";
import type { App } from "firebase-admin/app";
import type { Auth } from "firebase-admin/auth";
import type { Firestore } from "firebase-admin/firestore";
import type { Storage } from "firebase-admin/storage";
import {
  ADMIN_USERS_COLLECTION,
  FIREBASE_SESSION_COOKIE,
  getFirebasePublicConfig,
  getFirebaseServerConfig,
} from "@/lib/firebase/config";
import { LOCAL_ADMIN_COOKIE, isLocalAdminConfigured, verifyLocalSessionToken } from "@/lib/local-auth";

export interface AuthorizedAdmin {
  userId: string;
  email: string;
  username?: string | null;
  role: string;
  authMode: "firebase" | "local";
}

type FirebaseAdminModules = {
  app: typeof import("firebase-admin/app");
  auth: typeof import("firebase-admin/auth");
  firestore: typeof import("firebase-admin/firestore");
  storage: typeof import("firebase-admin/storage");
};

let cachedModules: FirebaseAdminModules | null = null;
let lastAdminInitError: string | null = null;

function loadFirebaseAdminModules(): FirebaseAdminModules | null {
  if (cachedModules) return cachedModules;
  try {
    // Load CJS entry points lazily inside try/catch so Vercel / Next serverless
    // functions never emit top-level TLA `import("firebase-admin/...")` ESM graphs.
    /* eslint-disable @typescript-eslint/no-require-imports */
    const appMod = require("firebase-admin/app") as typeof import("firebase-admin/app");
    const authMod = require("firebase-admin/auth") as typeof import("firebase-admin/auth");
    const firestoreMod = require("firebase-admin/firestore") as typeof import("firebase-admin/firestore");
    const storageMod = require("firebase-admin/storage") as typeof import("firebase-admin/storage");
    /* eslint-enable @typescript-eslint/no-require-imports */

    cachedModules = {
      app: appMod,
      auth: authMod,
      firestore: firestoreMod,
      storage: storageMod,
    };
    return cachedModules;
  } catch (err) {
    lastAdminInitError =
      err instanceof Error ? `module_load: ${err.message}` : "module_load: unknown error";
    console.error("[HOUSE OF REVA] Failed loading firebase-admin modules:", err);
    return null;
  }
}

export function getFirebaseAdminInitError(): string | null {
  return lastAdminInitError;
}

function getFirebaseAdminApp(): App | null {
  const serverConfig = getFirebaseServerConfig();
  if (!serverConfig) return null;

  const mods = loadFirebaseAdminModules();
  if (!mods) return null;

  try {
    const existing = mods.app.getApps().find((app) => app.name === "house-of-reva-admin");
    if (existing) {
      lastAdminInitError = null;
      return existing;
    }

    const initialized = mods.app.initializeApp(
      {
        credential: mods.app.cert({
          projectId: serverConfig.projectId,
          clientEmail: serverConfig.clientEmail,
          privateKey: serverConfig.privateKey,
        }),
        storageBucket: serverConfig.storageBucket,
      },
      "house-of-reva-admin",
    );
    lastAdminInitError = null;
    return initialized;
  } catch (err) {
    lastAdminInitError =
      err instanceof Error ? `app_init: ${err.message}` : "app_init: unknown error";
    console.error("[HOUSE OF REVA] Firebase Admin initialization failed:", err);
    return null;
  }
}

export function getFirebaseAdminAuth(): Auth | null {
  try {
    const app = getFirebaseAdminApp();
    const mods = loadFirebaseAdminModules();
    return app && mods ? mods.auth.getAuth(app) : null;
  } catch (err) {
    lastAdminInitError =
      err instanceof Error ? `auth_init: ${err.message}` : "auth_init: unknown error";
    console.error("[HOUSE OF REVA] Firebase Admin Auth error:", err);
    return null;
  }
}

export function getFirebaseAdminDb(): Firestore | null {
  try {
    const app = getFirebaseAdminApp();
    const mods = loadFirebaseAdminModules();
    return app && mods ? mods.firestore.getFirestore(app) : null;
  } catch (err) {
    lastAdminInitError =
      err instanceof Error ? `firestore_init: ${err.message}` : "firestore_init: unknown error";
    console.error("[HOUSE OF REVA] Firebase Admin Firestore error:", err);
    return null;
  }
}

export function getFirebaseAdminBucket() {
  try {
    const serverConfig = getFirebaseServerConfig();
    const app = getFirebaseAdminApp();
    const mods = loadFirebaseAdminModules();
    if (!app || !mods || !serverConfig?.storageBucket) return null;
    const storage: Storage = mods.storage.getStorage(app);
    return storage.bucket(serverConfig.storageBucket);
  } catch (err) {
    lastAdminInitError =
      err instanceof Error ? `storage_init: ${err.message}` : "storage_init: unknown error";
    console.error("[HOUSE OF REVA] Firebase Admin Storage error:", err);
    return null;
  }
}

/**
 * Checks if an email is explicitly allowlisted via server-only env vars.
 */
export function isEmailAllowlistedAsAdmin(email: string | undefined | null): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  const allowRaw =
    process.env.FIREBASE_ADMIN_EMAILS?.trim() ||
    process.env.ADMIN_EMAIL?.trim() ||
    "";
  if (!allowRaw) return false;
  const list = allowRaw
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return list.includes(normalized);
}

/**
 * Resolves an admin username (e.g. `rajveer`) or email against Firestore `admin_users`
 * or server env configuration before calling Firebase Auth sign-in.
 */
export async function resolveAdminLoginEmail(identifier: string): Promise<string | null> {
  const clean = identifier.trim().toLowerCase();
  if (!clean) return null;
  if (clean.includes("@")) return clean;

  const db = getFirebaseAdminDb();
  if (db) {
    try {
      const snap = await db
        .collection(ADMIN_USERS_COLLECTION)
        .where("username", "==", clean)
        .limit(1)
        .get();
      if (!snap.empty) {
        const data = snap.docs[0].data();
        if (typeof data.email === "string" && data.email.includes("@")) {
          return data.email.trim().toLowerCase();
        }
      }
    } catch {
      // Ignore query failure cleanly
    }
  }

  const envUsername = process.env.ADMIN_USERNAME?.trim().toLowerCase();
  const envEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (envUsername && envEmail && clean === envUsername) {
    return envEmail;
  }

  return null;
}

/**
 * Signs into Firebase Authentication via the official Google Identity Toolkit REST API
 * strictly from the Next.js server (passwords NEVER live in client code).
 */
export async function signInFirebasePassword(
  email: string,
  password: string,
): Promise<{ idToken: string; localId: string; email: string } | { errorCode: string }> {
  const publicConfig = getFirebasePublicConfig();
  if (!publicConfig) {
    return { errorCode: "FIREBASE_WEB_CONFIG_MISSING" };
  }

  const endpoint = `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${encodeURIComponent(publicConfig.apiKey)}`;
  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email,
      password,
      returnSecureToken: true,
    }),
    signal: AbortSignal.timeout(8000),
  });

  const payload = (await res.json()) as {
    idToken?: string;
    localId?: string;
    email?: string;
    error?: { message?: string };
  };

  if (!res.ok || !payload.idToken || !payload.localId) {
    return { errorCode: payload.error?.message || "INVALID_LOGIN_CREDENTIALS" };
  }

  return {
    idToken: payload.idToken,
    localId: payload.localId,
    email: (payload.email || email).toLowerCase(),
  };
}

/**
 * Verifies whether a Firebase Auth UID/email is registered as an authorized HOUSE OF REVA admin.
 */
export async function verifyAdminRecord(uid: string, email: string | undefined): Promise<{
  email: string;
  username: string | null;
  role: string;
} | null> {
  const auth = getFirebaseAdminAuth();
  const db = getFirebaseAdminDb();
  if (!auth || !db) return null;

  try {
    const docSnap = await db.collection(ADMIN_USERS_COLLECTION).doc(uid).get();
    if (docSnap.exists) {
      const data = docSnap.data() ?? {};
      return {
        email: String(data.email || email || "").toLowerCase(),
        username: typeof data.username === "string" ? data.username : null,
        role: String(data.role || "super_admin"),
      };
    }

    const userRecord = await auth.getUser(uid);
    const hasAdminClaim = userRecord.customClaims?.admin === true;
    const resolvedEmail = (userRecord.email || email || "").toLowerCase();
    if (hasAdminClaim || isEmailAllowlistedAsAdmin(resolvedEmail)) {
      return {
        email: resolvedEmail,
        username: resolvedEmail ? resolvedEmail.split("@")[0] : null,
        role: "super_admin",
      };
    }
  } catch {
    return null;
  }

  return null;
}

/**
 * Enforces strict server-side authorization on `/admin` and all `/api/admin/*` endpoints.
 * When Firebase Admin SDK is configured, ONLY valid non-revoked Firebase session cookies pass.
 * Before Firebase keys are added in development, falls back strictly to server-only scrypt auth.
 */
export async function getAuthorizedAdmin(): Promise<AuthorizedAdmin | null> {
  try {
    const cookieStore = await cookies();
    const firebaseConfigured =
      getFirebaseServerConfig() !== null && getFirebasePublicConfig() !== null;

    if (firebaseConfigured) {
      const sessionCookie = cookieStore.get(FIREBASE_SESSION_COOKIE)?.value;
      const auth = getFirebaseAdminAuth();
      if (!sessionCookie || !auth) return null;

      const decoded = await auth.verifySessionCookie(sessionCookie, true);
      const adminRecord = await verifyAdminRecord(decoded.uid, decoded.email);
      if (!adminRecord) return null;

      return {
        userId: decoded.uid,
        email: adminRecord.email,
        username: adminRecord.username,
        role: adminRecord.role,
        authMode: "firebase",
      };
    }

    // Pre-Firebase local server-only scrypt auth (when Firebase env keys are not set yet)
    if (isLocalAdminConfigured()) {
      const localToken = cookieStore.get(LOCAL_ADMIN_COOKIE)?.value;
      const localSession = verifyLocalSessionToken(localToken);
      if (localSession) {
        return {
          userId: `local:${localSession.username}`,
          email: localSession.email,
          username: localSession.username,
          role: "super_admin",
          authMode: "local",
        };
      }
    }

    return null;
  } catch {
    return null;
  }
}
