export interface FirebasePublicConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  measurementId?: string;
}

export interface FirebaseServerConfig {
  projectId: string;
  clientEmail: string;
  privateKey: string;
  storageBucket: string;
}

function cleanEnv(value: string | undefined): string {
  return (value ?? "").trim();
}

function stripOuterQuotes(value: string): string {
  let out = value.trim();
  while (
    (out.startsWith('"') && out.endsWith('"')) ||
    (out.startsWith("'") && out.endsWith("'"))
  ) {
    out = out.slice(1, -1).trim();
  }
  if (out.endsWith(",")) {
    out = out.slice(0, -1).trim();
    while (
      (out.startsWith('"') && out.endsWith('"')) ||
      (out.startsWith("'") && out.endsWith("'"))
    ) {
      out = out.slice(1, -1).trim();
    }
  }
  return out;
}

/**
 * Normalizes `FIREBASE_PRIVATE_KEY` regardless of whether it was pasted into Vercel / `.env`
 * with surrounding quotes, escaped `\\n`, CRLF endings, or single-line whitespace.
 */
export function normalizeFirebasePrivateKey(raw: string | undefined): string {
  let key = stripOuterQuotes(cleanEnv(raw));
  if (!key) return "";

  // Handle double-escaped (`\\\\n`) or single-escaped (`\\n`) newlines and CRLF
  key = key.replace(/\\\\n/g, "\n").replace(/\\n/g, "\n").replace(/\r\n/g, "\n").replace(/\r/g, "\n");

  const beginMarker = "-----BEGIN PRIVATE KEY-----";
  const endMarker = "-----END PRIVATE KEY-----";
  const beginIdx = key.indexOf(beginMarker);
  const endIdx = key.indexOf(endMarker);

  if (beginIdx !== -1 && endIdx > beginIdx) {
    const inner = key
      .slice(beginIdx + beginMarker.length, endIdx)
      .replace(/\\n/g, "\n")
      .replace(/\s+/g, "");
    if (inner.length > 0) {
      const lines = inner.match(/.{1,64}/g) ?? [inner];
      return `${beginMarker}\n${lines.join("\n")}\n${endMarker}\n`;
    }
  }

  return key;
}

function isPlaceholder(value: string): boolean {
  const lower = value.toLowerCase();
  return (
    !lower ||
    lower.includes("your-") ||
    lower.includes("paste-") ||
    lower.includes("replace-") ||
    lower === "undefined" ||
    lower === "null"
  );
}

/**
 * Public Firebase Web SDK configuration used strictly for read-only Firestore real-time
 * listeners (`onSnapshot`) on the storefront. Contains zero secrets or passwords.
 */
export function getFirebasePublicConfig(): FirebasePublicConfig | null {
  const apiKey = cleanEnv(process.env.NEXT_PUBLIC_FIREBASE_API_KEY);
  const projectId = cleanEnv(process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID);
  const authDomain =
    cleanEnv(process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN) ||
    (projectId ? `${projectId}.firebaseapp.com` : "");
  const storageBucket =
    cleanEnv(process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET) ||
    (projectId ? `${projectId}.firebasestorage.app` : "");
  const messagingSenderId = cleanEnv(process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID);
  const appId = cleanEnv(process.env.NEXT_PUBLIC_FIREBASE_APP_ID);
  const measurementId = cleanEnv(process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID);

  if (isPlaceholder(apiKey) || isPlaceholder(projectId)) {
    return null;
  }

  return {
    apiKey,
    authDomain,
    projectId,
    storageBucket,
    messagingSenderId,
    appId,
    ...(measurementId && !isPlaceholder(measurementId) ? { measurementId } : {}),
  };
}

/**
 * Server-only Firebase Admin SDK credentials for Firebase Auth verification,
 * Firestore writes, and Firebase Storage uploads/deletions.
 */
export function getFirebaseServerConfig(): FirebaseServerConfig | null {
  const projectId = stripOuterQuotes(
    cleanEnv(process.env.FIREBASE_PROJECT_ID) ||
      cleanEnv(process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID),
  );
  const clientEmail = stripOuterQuotes(cleanEnv(process.env.FIREBASE_CLIENT_EMAIL));
  const privateKey = normalizeFirebasePrivateKey(process.env.FIREBASE_PRIVATE_KEY);
  const storageBucket = stripOuterQuotes(
    cleanEnv(process.env.FIREBASE_STORAGE_BUCKET) ||
      cleanEnv(process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET) ||
      (projectId ? `${projectId}.firebasestorage.app` : ""),
  );

  if (
    isPlaceholder(projectId) ||
    isPlaceholder(clientEmail) ||
    isPlaceholder(privateKey) ||
    !privateKey.includes("BEGIN PRIVATE KEY") ||
    !privateKey.includes("END PRIVATE KEY")
  ) {
    return null;
  }

  return {
    projectId,
    clientEmail,
    privateKey,
    storageBucket,
  };
}

export function getFirebaseEnvDiagnostics() {
  const rawKey = cleanEnv(process.env.FIREBASE_PRIVATE_KEY);
  const normalizedKey = normalizeFirebasePrivateKey(process.env.FIREBASE_PRIVATE_KEY);
  return {
    hasPublicConfig: getFirebasePublicConfig() !== null,
    hasServerConfig: getFirebaseServerConfig() !== null,
    hasProjectId: Boolean(
      cleanEnv(process.env.FIREBASE_PROJECT_ID) || cleanEnv(process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID),
    ),
    hasClientEmail: Boolean(cleanEnv(process.env.FIREBASE_CLIENT_EMAIL)),
    rawKeyLength: rawKey.length,
    hadOuterQuotes: rawKey.startsWith('"') || rawKey.startsWith("'"),
    hasPemBegin: normalizedKey.includes("-----BEGIN PRIVATE KEY-----"),
    hasPemEnd: normalizedKey.includes("-----END PRIVATE KEY-----"),
    normalizedLines: normalizedKey ? normalizedKey.split("\n").filter(Boolean).length : 0,
  };
}

export function isFirebaseConfigured(): boolean {
  return getFirebasePublicConfig() !== null && getFirebaseServerConfig() !== null;
}

export const PRODUCTS_COLLECTION = "products";
export const SITE_CONFIG_COLLECTION = "site_config";
export const LANDING_MEDIA_DOC = "landing_media";
export const SITE_COPY_DOC = "website_copy";
export const STATIC_PHOTOS_COLLECTION = "static_photos";
export const MEDIA_ASSETS_COLLECTION = "media_assets";
export const ADMIN_USERS_COLLECTION = "admin_users";
export const FIREBASE_SESSION_COOKIE = "hor_firebase_session";
