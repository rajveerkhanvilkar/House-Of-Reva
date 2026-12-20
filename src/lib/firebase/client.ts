"use client";

import { initializeApp, getApps, getApp, type FirebaseApp } from "firebase/app";
import { getFirestore, type Firestore } from "firebase/firestore";
import { getFirebasePublicConfig } from "@/lib/firebase/config";

let cachedApp: FirebaseApp | null = null;
let cachedDb: Firestore | null = null;

/**
 * Browser-safe read-only Firestore instance for instant real-time storefront synchronization.
 * Returns null cleanly when Firebase Web env variables are not configured yet.
 */
export function getFirebaseClientDb(): Firestore | null {
  if (cachedDb) return cachedDb;

  const config = getFirebasePublicConfig();
  if (!config) return null;

  try {
    cachedApp = getApps().length > 0 ? getApp() : initializeApp(config);
    cachedDb = getFirestore(cachedApp);
    return cachedDb;
  } catch {
    return null;
  }
}
