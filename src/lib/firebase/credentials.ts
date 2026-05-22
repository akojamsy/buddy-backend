import { cert, type ServiceAccount } from "firebase-admin/app";

function normalizePrivateKey(key: string): string {
  let normalized = key.trim();

  if (
    (normalized.startsWith('"') && normalized.endsWith('"')) ||
    (normalized.startsWith("'") && normalized.endsWith("'"))
  ) {
    normalized = normalized.slice(1, -1);
  }

  return normalized.replace(/\\n/g, "\n");
}

function credentialFromServiceAccountJson(): ServiceAccount | null {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!raw?.trim()) {
    return null;
  }

  try {
    const parsed = JSON.parse(raw) as ServiceAccount & {
      private_key?: string;
    };

    if (parsed.private_key) {
      parsed.private_key = normalizePrivateKey(parsed.private_key);
    }

    return parsed;
  } catch {
    throw new Error(
      "FIREBASE_SERVICE_ACCOUNT_JSON is set but is not valid JSON",
    );
  }
}

function credentialFromEnvVars(): ServiceAccount {
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY;

  if (!projectId || !clientEmail || !privateKey) {
    throw new Error(
      "Set FIREBASE_SERVICE_ACCOUNT_JSON, or FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY",
    );
  }

  return {
    projectId,
    clientEmail,
    privateKey: normalizePrivateKey(privateKey),
  };
}

export function getFirebaseCredential() {
  const serviceAccount =
    credentialFromServiceAccountJson() ?? credentialFromEnvVars();

  return cert(serviceAccount);
}

export function getFirebaseConfigStatus(): {
  ok: boolean;
  method: "json" | "env" | "none";
  missing: string[];
} {
  if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim()) {
    try {
      credentialFromServiceAccountJson();
      return { ok: true, method: "json", missing: [] };
    } catch {
      return {
        ok: false,
        method: "json",
        missing: ["FIREBASE_SERVICE_ACCOUNT_JSON (invalid JSON)"],
      };
    }
  }

  const missing: string[] = [];
  if (!process.env.FIREBASE_PROJECT_ID) missing.push("FIREBASE_PROJECT_ID");
  if (!process.env.FIREBASE_CLIENT_EMAIL) missing.push("FIREBASE_CLIENT_EMAIL");
  if (!process.env.FIREBASE_PRIVATE_KEY) missing.push("FIREBASE_PRIVATE_KEY");

  if (missing.length === 0) {
    return { ok: true, method: "env", missing: [] };
  }

  return { ok: false, method: "none", missing };
}
