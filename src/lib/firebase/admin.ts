import { getApps, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { getFirebaseCredential } from "@/lib/firebase/credentials";

function initFirebaseAdmin() {
  if (getApps().length > 0) {
    return getApps()[0];
  }

  return initializeApp({
    credential: getFirebaseCredential(),
  });
}

export function getDb() {
  initFirebaseAdmin();
  return getFirestore();
}

export const COLLECTIONS = {
  ADMINS: "admins",
  ADMIN_SESSIONS: "admin_sessions",
} as const;
