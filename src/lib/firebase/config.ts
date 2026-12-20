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
  const projectId =
    cleanEnv(process.env.FIREBASE_PROJECT_ID) ||
    cleanEnv(process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID);
  const clientEmail = cleanEnv(process.env.FIREBASE_CLIENT_EMAIL);
  const rawPrivateKey = cleanEnv(process.env.FIREBASE_PRIVATE_KEY);
  const privateKey = rawPrivateKey.replace(/\\n/g, "\n");
  const storageBucket =
    cleanEnv(process.env.FIREBASE_STORAGE_BUCKET) ||
    cleanEnv(process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET) ||
    (projectId ? `${projectId}.firebasestorage.app` : "");

  if (
    isPlaceholder(projectId) ||
    isPlaceholder(clientEmail) ||
    isPlaceholder(privateKey) ||
    !privateKey.includes("BEGIN PRIVATE KEY")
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
