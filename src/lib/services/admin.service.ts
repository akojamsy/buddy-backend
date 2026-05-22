import bcrypt from "bcryptjs";
import { Timestamp } from "firebase-admin/firestore";
import {
  createOpaqueSessionId,
  createSessionToken,
  getTokenExpiryDate,
  verifySessionToken,
} from "@/lib/auth/token";
import { COLLECTIONS, getDb } from "@/lib/firebase/admin";
import { generateOtp, getOtpExpiryDate, isOtpExpired } from "@/lib/otp";
import type {
  AdminDocument,
  AuthResponseData,
  OtpVerifyStatus,
} from "@/lib/types/admin";

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function adminRef(email: string) {
  return getDb().collection(COLLECTIONS.ADMINS).doc(normalizeEmail(email));
}

async function saveSession(
  email: string,
  token: string,
): Promise<void> {
  const db = getDb();
  const sessionId = createOpaqueSessionId();
  const now = Timestamp.now();
  const expiresAt = Timestamp.fromDate(getTokenExpiryDate());

  await db.collection(COLLECTIONS.ADMIN_SESSIONS).doc(sessionId).set({
    email: normalizeEmail(email),
    token,
    created_at: now,
    expires_at: expiresAt,
  });
}

async function setOtpForAdmin(
  email: string,
): Promise<{ otp: number; expiresAt: Date }> {
  const otp = generateOtp();
  const expiresAt = getOtpExpiryDate();

  await adminRef(email).update({
    otp,
    otp_expires_at: Timestamp.fromDate(expiresAt),
    otp_verified: false,
    updated_at: Timestamp.now(),
  });

  return { otp, expiresAt };
}

export async function registerAdmin(input: {
  first_name: string;
  last_name: string;
  email: string;
  password: string;
}): Promise<
  | { ok: true; data: AuthResponseData }
  | { ok: false; code: "EMAIL_EXISTS" | "INTERNAL" }
> {
  const email = normalizeEmail(input.email);
  const ref = adminRef(email);
  const existing = await ref.get();

  if (existing.exists) {
    return { ok: false, code: "EMAIL_EXISTS" };
  }

  const password_hash = await bcrypt.hash(input.password, 12);
  const otp = generateOtp();
  const otpExpiresAt = getOtpExpiryDate();
  const now = Timestamp.now();

  const admin: Omit<AdminDocument, "email"> & { email: string } = {
    first_name: input.first_name.trim(),
    last_name: input.last_name.trim(),
    email,
    password_hash,
    otp,
    otp_expires_at: Timestamp.fromDate(otpExpiresAt),
    otp_verified: false,
    created_at: now,
    updated_at: now,
  };

  await ref.set(admin);

  const token = createSessionToken(email);
  await saveSession(email, token);

  return { ok: true, data: { token, otp } };
}

export async function loginAdmin(input: {
  email: string;
  password: string;
}): Promise<
  | { ok: true; data: AuthResponseData }
  | { ok: false; code: "INVALID_CREDENTIALS" }
> {
  const email = normalizeEmail(input.email);
  const snapshot = await adminRef(email).get();

  if (!snapshot.exists) {
    return { ok: false, code: "INVALID_CREDENTIALS" };
  }

  const admin = snapshot.data() as AdminDocument;
  const passwordValid = await bcrypt.compare(
    input.password,
    admin.password_hash,
  );

  if (!passwordValid) {
    return { ok: false, code: "INVALID_CREDENTIALS" };
  }

  const { otp } = await setOtpForAdmin(email);
  const token = createSessionToken(email);
  await saveSession(email, token);

  return { ok: true, data: { token, otp } };
}

export async function verifyOtp(input: {
  email: string;
  otp: string;
}): Promise<{ status: OtpVerifyStatus }> {
  const email = normalizeEmail(input.email);
  const snapshot = await adminRef(email).get();

  if (!snapshot.exists) {
    return { status: "invalid" };
  }

  const admin = snapshot.data() as AdminDocument;
  const storedOtp = String(admin.otp).padStart(4, "0");
  const submittedOtp = input.otp.trim();

  if (storedOtp !== submittedOtp && String(admin.otp) !== submittedOtp) {
    return { status: "invalid" };
  }

  const expiresAt = admin.otp_expires_at?.toDate();
  if (isOtpExpired(expiresAt)) {
    return { status: "expired" };
  }

  await adminRef(email).update({
    otp_verified: true,
    updated_at: Timestamp.now(),
  });

  return { status: "valid" };
}

export async function resendOtp(input: {
  email: string;
}): Promise<
  | { ok: true; data: { otp: number } }
  | { ok: false; code: "NOT_FOUND" }
> {
  const email = normalizeEmail(input.email);
  const snapshot = await adminRef(email).get();

  if (!snapshot.exists) {
    return { ok: false, code: "NOT_FOUND" };
  }

  const { otp } = await setOtpForAdmin(email);
  return { ok: true, data: { otp } };
}

export async function resolveEmailFromRequest(
  bodyEmail: string | undefined,
  authHeader: string | null,
): Promise<string | null> {
  if (bodyEmail) {
    return normalizeEmail(bodyEmail);
  }

  if (!authHeader?.startsWith("Bearer ")) {
    return null;
  }

  const token = authHeader.slice(7).trim();
  const sessions = await getDb()
    .collection(COLLECTIONS.ADMIN_SESSIONS)
    .where("token", "==", token)
    .limit(1)
    .get();

  if (!sessions.empty) {
    const session = sessions.docs[0].data();
    const expiresAt = session.expires_at?.toDate();
    if (expiresAt && new Date() <= expiresAt) {
      return session.email as string;
    }
  }

  const verified = verifySessionToken(token);
  return verified?.email ?? null;
}
