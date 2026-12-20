import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { getFirebaseAdminBucket, getFirebaseAdminDb } from "@/lib/firebase/server";
import {
  LANDING_MEDIA_DOC,
  MEDIA_ASSETS_COLLECTION,
  SITE_CONFIG_COLLECTION,
  STATIC_PHOTOS_COLLECTION,
} from "@/lib/firebase/config";
import { removeLocalUpload } from "@/lib/local-store";
import {
  getDefaultSiteMedia,
  SITE_MEDIA_SLOTS,
  type SiteMediaMap,
  type SiteMediaSlotKey,
  type SiteMediaSlotMeta,
  type SiteMediaState,
  type StaticPhotoItem,
} from "@/lib/site-media-config";

export {
  getDefaultSiteMedia,
  SITE_MEDIA_SLOTS,
  type SiteMediaMap,
  type SiteMediaSlotKey,
  type SiteMediaSlotMeta,
  type SiteMediaState,
  type StaticPhotoItem,
};

const DATA_DIR = path.resolve(process.cwd(), ".data");
const SITE_MEDIA_FILE = path.join(DATA_DIR, "site-media.json");
const STATIC_PHOTOS_FILE = path.join(DATA_DIR, "static-photos.json");

type CustomSlotsMap = Partial<
  Record<SiteMediaSlotKey, { url: string; image_path?: string | null }>
>;

export async function removeMediaAsset(imagePath: string | null | undefined): Promise<void> {
  if (!imagePath) return;
  if (imagePath.startsWith("local:")) {
    removeLocalUpload(imagePath);
    return;
  }

  if (imagePath.startsWith("firestore:")) {
    const db = getFirebaseAdminDb();
    if (!db) return;
    const docId = path.basename(imagePath.slice("firestore:".length));
    try {
      await db.collection(MEDIA_ASSETS_COLLECTION).doc(docId).delete();
    } catch {
      // Ignore cleanup errors for missing Firestore docs
    }
    return;
  }

  const bucket = getFirebaseAdminBucket();
  if (!bucket) return;
  try {
    await bucket.file(imagePath).delete({ ignoreNotFound: true });
  } catch {
    // Ignore cleanup errors for missing storage objects
  }
}

function buildStateFromCustomSlots(customSlots: CustomSlotsMap): SiteMediaState {
  const defaults = getDefaultSiteMedia();
  const slots: SiteMediaMap = { ...defaults };

  for (const meta of SITE_MEDIA_SLOTS) {
    const custom = customSlots[meta.key];
    if (custom?.url && typeof custom.url === "string") {
      slots[meta.key] = custom.url;
    }
  }

  return { slots, customSlots };
}

function readLocalCustomSlots(): CustomSlotsMap {
  try {
    if (!fs.existsSync(SITE_MEDIA_FILE)) return {};
    const parsed = JSON.parse(fs.readFileSync(SITE_MEDIA_FILE, "utf8")) as unknown;
    return parsed && typeof parsed === "object" ? (parsed as CustomSlotsMap) : {};
  } catch {
    return {};
  }
}

export async function getSiteMediaState(): Promise<SiteMediaState> {
  const db = getFirebaseAdminDb();
  if (db) {
    try {
      const snap = await db.collection(SITE_CONFIG_COLLECTION).doc(LANDING_MEDIA_DOC).get();
      const data = snap.exists ? (snap.data()?.customSlots as CustomSlotsMap | undefined) : {};
      return buildStateFromCustomSlots(data ?? {});
    } catch {
      return buildStateFromCustomSlots(readLocalCustomSlots());
    }
  }

  return buildStateFromCustomSlots(readLocalCustomSlots());
}

export async function listStaticPhotos(): Promise<StaticPhotoItem[]> {
  const db = getFirebaseAdminDb();
  if (db) {
    try {
      const snap = await db.collection(STATIC_PHOTOS_COLLECTION).get();
      return snap.docs
        .map((docSnap) => {
          const data = docSnap.data();
          return {
            id: docSnap.id,
            title: String(data.title ?? "Atelier Static Photo"),
            image_url: String(data.image_url ?? ""),
            image_path: typeof data.image_path === "string" ? data.image_path : null,
            created_at: String(data.created_at ?? new Date().toISOString()),
          } satisfies StaticPhotoItem;
        })
        .sort(
          (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
        );
    } catch {
      // Fallback below
    }
  }

  try {
    if (!fs.existsSync(STATIC_PHOTOS_FILE)) return [];
    const parsed = JSON.parse(fs.readFileSync(STATIC_PHOTOS_FILE, "utf8")) as unknown;
    if (!Array.isArray(parsed)) return [];
    return (parsed as StaticPhotoItem[]).sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
    );
  } catch {
    return [];
  }
}

export async function setSiteMediaSlot(
  slot: SiteMediaSlotKey,
  url: string | null,
  imagePath?: string | null,
): Promise<SiteMediaState> {
  const db = getFirebaseAdminDb();
  const current = await getSiteMediaState();
  const customSlots: CustomSlotsMap = { ...current.customSlots };
  const existing = customSlots[slot];

  if (!url) {
    if (existing?.image_path && existing.image_path !== imagePath) {
      const vault = await listStaticPhotos();
      const stillInVault = vault.some((item) => item.image_path === existing.image_path);
      if (!stillInVault) {
        await removeMediaAsset(existing.image_path);
      }
    }
    delete customSlots[slot];
  } else {
    customSlots[slot] = { url, image_path: imagePath ?? null };
  }

  if (db) {
    await db
      .collection(SITE_CONFIG_COLLECTION)
      .doc(LANDING_MEDIA_DOC)
      .set(
        {
          customSlots,
          updated_at: new Date().toISOString(),
        },
        { merge: true },
      );
    return buildStateFromCustomSlots(customSlots);
  }

  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(SITE_MEDIA_FILE, JSON.stringify(customSlots, null, 2), "utf8");
  return buildStateFromCustomSlots(customSlots);
}

export async function addStaticPhoto(input: {
  title: string;
  image_url: string;
  image_path?: string | null;
}): Promise<StaticPhotoItem> {
  const db = getFirebaseAdminDb();
  const item: StaticPhotoItem = {
    id: crypto.randomUUID(),
    title: input.title.trim() || "Atelier Static Photo",
    image_url: input.image_url,
    image_path: input.image_path ?? null,
    created_at: new Date().toISOString(),
  };

  if (db) {
    await db.collection(STATIC_PHOTOS_COLLECTION).doc(item.id).set(item);
    return item;
  }

  const all = await listStaticPhotos();
  all.unshift(item);
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(STATIC_PHOTOS_FILE, JSON.stringify(all, null, 2), "utf8");
  return item;
}

export async function removeStaticPhoto(id: string): Promise<StaticPhotoItem | null> {
  const db = getFirebaseAdminDb();

  if (db) {
    const docRef = db.collection(STATIC_PHOTOS_COLLECTION).doc(id);
    const snap = await docRef.get();
    if (!snap.exists) return null;
    const data = snap.data() ?? {};
    const removed: StaticPhotoItem = {
      id: snap.id,
      title: String(data.title ?? ""),
      image_url: String(data.image_url ?? ""),
      image_path: typeof data.image_path === "string" ? data.image_path : null,
      created_at: String(data.created_at ?? new Date().toISOString()),
    };

    await docRef.delete();

    const current = await getSiteMediaState();
    const customSlots: CustomSlotsMap = { ...current.customSlots };
    let slotsChanged = false;
    for (const key of Object.keys(customSlots) as SiteMediaSlotKey[]) {
      if (customSlots[key]?.url === removed.image_url) {
        delete customSlots[key];
        slotsChanged = true;
      }
    }
    if (slotsChanged) {
      await db
        .collection(SITE_CONFIG_COLLECTION)
        .doc(LANDING_MEDIA_DOC)
        .set({ customSlots, updated_at: new Date().toISOString() });
    }

    await removeMediaAsset(removed.image_path);
    return removed;
  }

  const all = await listStaticPhotos();
  const idx = all.findIndex((item) => item.id === id);
  if (idx === -1) return null;
  const [removed] = all.splice(idx, 1);
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(STATIC_PHOTOS_FILE, JSON.stringify(all, null, 2), "utf8");

  const customSlots = readLocalCustomSlots();
  let slotsChanged = false;
  for (const key of Object.keys(customSlots) as SiteMediaSlotKey[]) {
    if (customSlots[key]?.url === removed.image_url) {
      delete customSlots[key];
      slotsChanged = true;
    }
  }
  if (slotsChanged) {
    fs.writeFileSync(SITE_MEDIA_FILE, JSON.stringify(customSlots, null, 2), "utf8");
  }

  removeLocalUpload(removed.image_path);
  return removed;
}
