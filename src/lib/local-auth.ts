import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

export const LOCAL_ADMIN_COOKIE = "hor_local_admin_session";

interface LocalAuthFile {
  username: string;
  email: string;
  passwordHash: string;
  updatedAt: string;
}

const DATA_DIR = path.resolve(process.cwd(), ".data");
const AUTH_FILE = path.join(DATA_DIR, "admin-auth.json");

function getSessionSecret(): string | null {
  const secret = process.env.ADMIN_SESSION_SECRET?.trim();
  if (!secret || secret.length < 16) return null;
  return secret;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${derived}`;
}

export function verifyPasswordHash(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, "hex");
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function readLocalAuthRecord(): { username: string; email: string; passwordHash: string } | null {
  // Check dynamically updated credential file first (supports password rotation in dashboard)
  try {
    if (fs.existsSync(AUTH_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(AUTH_FILE, "utf8")) as Partial<LocalAuthFile>;
      if (parsed.username && parsed.passwordHash) {
        return {
          username: parsed.username.toLowerCase(),
          email: (parsed.email || `${parsed.username}@houseofreva.com`).toLowerCase(),
          passwordHash: parsed.passwordHash,
        };
      }
    }
  } catch {
    // Fallback to env config
  }

  const username = process.env.LOCAL_ADMIN_USERNAME?.trim().toLowerCase();
  const passwordHash = process.env.LOCAL_ADMIN_PASSWORD_HASH?.trim();
  const email = (
    process.env.LOCAL_ADMIN_EMAIL?.trim() || (username ? `${username}@houseofreva.com` : "")
  ).toLowerCase();

  if (!username || !passwordHash) return null;
  return { username, email, passwordHash };
}

export function isLocalAdminConfigured(): boolean {
  return Boolean(readLocalAuthRecord() && getSessionSecret());
}

export function verifyLocalAdminCredentials(
  identifier: string,
  password: string,
): { username: string; email: string } | null {
  const record = readLocalAuthRecord();
  if (!record) return null;
  const normalized = identifier.trim().toLowerCase();
  if (normalized !== record.username && normalized !== record.email) {
    return null;
  }
  if (!verifyPasswordHash(password, record.passwordHash)) {
    return null;
  }
  return { username: record.username, email: record.email };
}

export function updateLocalAdminPassword(newPassword: string): void {
  const existing = readLocalAuthRecord();
  if (!existing) {
    throw new Error("Local administrator configuration not found.");
  }
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const payload: LocalAuthFile = {
    username: existing.username,
    email: existing.email,
    passwordHash: hashPassword(newPassword),
    updatedAt: new Date().toISOString(),
  };
  fs.writeFileSync(AUTH_FILE, JSON.stringify(payload, null, 2), "utf8");
}

export function createLocalSessionToken(username: string, email: string): string {
  const secret = getSessionSecret();
  if (!secret) {
    throw new Error("ADMIN_SESSION_SECRET is missing.");
  }
  const exp = Date.now() + 7 * 24 * 60 * 60 * 1000; // 7 days
  const payloadObj = { u: username, e: email, exp };
  const payloadB64 = Buffer.from(JSON.stringify(payloadObj)).toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(payloadB64).digest("base64url");
  return `${payloadB64}.${sig}`;
}

export function verifyLocalSessionToken(
  token: string | undefined | null,
): { username: string; email: string } | null {
  if (!token) return null;
  const secret = getSessionSecret();
  if (!secret) return null;

  const dotIdx = token.indexOf(".");
  if (dotIdx === -1) return null;
  const payloadB64 = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  if (!payloadB64 || !sig) return null;

  const expectedSig = crypto.createHmac("sha256", secret).update(payloadB64).digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8")) as {
      u?: string;
      e?: string;
      exp?: number;
    };
    if (!parsed.u || !parsed.e || !parsed.exp || parsed.exp < Date.now()) {
      return null;
    }
    return { username: parsed.u, email: parsed.e };
  } catch {
    return null;
  }
}
