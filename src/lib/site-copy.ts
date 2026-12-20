import fs from "node:fs";
import path from "node:path";
import { SITE_CONFIG_COLLECTION, SITE_COPY_DOC } from "@/lib/firebase/config";
import { getFirebaseAdminDb } from "@/lib/firebase/server";
import {
  SITE_COPY_FIELDS,
  getDefaultSiteCopy,
  type SiteCopyKey,
  type SiteCopyMap,
  type SiteCopyState,
} from "@/lib/site-copy-config";

export {
  SITE_COPY_FIELDS,
  SITE_COPY_SECTIONS,
  getDefaultSiteCopy,
  type SiteCopyFieldMeta,
  type SiteCopyKey,
  type SiteCopyMap,
  type SiteCopyState,
} from "@/lib/site-copy-config";

const DATA_DIR = path.resolve(process.cwd(), ".data");
const SITE_COPY_FILE = path.join(DATA_DIR, "site-copy.json");
const VALID_COPY_KEYS = new Set<SiteCopyKey>(SITE_COPY_FIELDS.map((f) => f.key));

function getEnvBaseCopy(): SiteCopyMap {
  const email = process.env.NEXT_PUBLIC_BOUTIQUE_EMAIL?.trim();
  const whatsapp = process.env.NEXT_PUBLIC_BOUTIQUE_WHATSAPP?.trim();
  const phoneDisplay = process.env.NEXT_PUBLIC_BOUTIQUE_PHONE_DISPLAY?.trim();
  const contactName = process.env.NEXT_PUBLIC_BOUTIQUE_CONTACT_NAME?.trim();
  const city = process.env.NEXT_PUBLIC_BOUTIQUE_CITY?.trim();
  const paymentNumber = process.env.NEXT_PUBLIC_PAYMENT_NUMBER?.trim();
  const paymentUpiId = process.env.NEXT_PUBLIC_PAYMENT_UPI_ID?.trim();

  return getDefaultSiteCopy({
    ...(email ? { contact_email: email } : {}),
    ...(whatsapp ? { contact_whatsapp: whatsapp } : {}),
    ...(phoneDisplay ? { contact_phone_display: phoneDisplay } : {}),
    ...(contactName ? { contact_name: contactName } : {}),
    ...(city ? { contact_city: city } : {}),
    ...(city ? { hero_badge: `Couture Atelier · ${city}` } : {}),
    ...(paymentNumber ? { payment_number: paymentNumber } : {}),
    ...(paymentUpiId ? { payment_upi_id: paymentUpiId } : {}),
  });
}

function readLocalOverrides(): Partial<SiteCopyMap> {
  try {
    if (!fs.existsSync(SITE_COPY_FILE)) return {};
    const parsed = JSON.parse(fs.readFileSync(SITE_COPY_FILE, "utf8")) as unknown;
    return parsed && typeof parsed === "object" ? (parsed as Partial<SiteCopyMap>) : {};
  } catch {
    return {};
  }
}

function mergeCopyState(rawOverrides: Partial<Record<string, unknown>>): SiteCopyState {
  const defaults = getEnvBaseCopy();
  const values: SiteCopyMap = { ...defaults };
  const overrides: Partial<SiteCopyMap> = {};

  for (const field of SITE_COPY_FIELDS) {
    const raw = rawOverrides[field.key];
    if (typeof raw === "string") {
      const trimmed = raw.trim();
      if (trimmed.length > 0 && trimmed !== defaults[field.key]) {
        values[field.key] = trimmed;
        overrides[field.key] = trimmed;
      }
    }
  }

  return { values, overrides };
}

export async function getSiteCopyState(): Promise<SiteCopyState> {
  const db = getFirebaseAdminDb();
  if (db) {
    try {
      const snap = await db.collection(SITE_CONFIG_COLLECTION).doc(SITE_COPY_DOC).get();
      const raw = snap.exists
        ? ((snap.data()?.values as Record<string, unknown> | undefined) ?? {})
        : {};
      return mergeCopyState(raw);
    } catch {
      return mergeCopyState(readLocalOverrides());
    }
  }

  return mergeCopyState(readLocalOverrides());
}

export async function updateSiteCopyValues(
  patch: Partial<Record<string, unknown>>,
): Promise<SiteCopyState> {
  const current = await getSiteCopyState();
  const nextOverrides: Record<string, string> = { ...current.overrides };
  const defaults = getEnvBaseCopy();

  for (const [k, v] of Object.entries(patch)) {
    const key = k as SiteCopyKey;
    if (!VALID_COPY_KEYS.has(key)) continue;

    if (v === null) {
      delete nextOverrides[key];
      continue;
    }

    if (typeof v === "string") {
      const trimmed = v.trim().slice(0, 1500);
      if (!trimmed || trimmed === defaults[key]) {
        delete nextOverrides[key];
      } else {
        nextOverrides[key] = trimmed;
      }
    }
  }

  const db = getFirebaseAdminDb();
  if (db) {
    await db
      .collection(SITE_CONFIG_COLLECTION)
      .doc(SITE_COPY_DOC)
      .set(
        {
          values: nextOverrides,
          updated_at: new Date().toISOString(),
        },
      );
    return mergeCopyState(nextOverrides);
  }

  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(SITE_COPY_FILE, JSON.stringify(nextOverrides, null, 2), "utf8");
  return mergeCopyState(nextOverrides);
}

export async function resetAllSiteCopy(): Promise<SiteCopyState> {
  const db = getFirebaseAdminDb();
  if (db) {
    await db
      .collection(SITE_CONFIG_COLLECTION)
      .doc(SITE_COPY_DOC)
      .set({ values: {}, updated_at: new Date().toISOString() });
    return mergeCopyState({});
  }

  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(SITE_COPY_FILE, JSON.stringify({}, null, 2), "utf8");
  return mergeCopyState({});
}
