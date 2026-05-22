import { randomBytes } from "crypto";
import jwt, { type SignOptions } from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET ?? "";
const JWT_EXPIRES_IN_RAW = process.env.JWT_EXPIRES_IN ?? "7d";
const JWT_EXPIRES_IN = JWT_EXPIRES_IN_RAW as SignOptions["expiresIn"];

export function createSessionToken(email: string): string {
  if (!JWT_SECRET) {
    throw new Error("JWT_SECRET is not set");
  }

  return jwt.sign({ email, type: "admin" }, JWT_SECRET, {
    expiresIn: JWT_EXPIRES_IN,
  });
}

export function createOpaqueSessionId(): string {
  return randomBytes(32).toString("hex");
}

export function verifySessionToken(
  token: string,
): { email: string } | null {
  if (!JWT_SECRET) {
    return null;
  }

  try {
    const payload = jwt.verify(token, JWT_SECRET) as {
      email?: string;
      type?: string;
    };

    if (payload.type !== "admin" || !payload.email) {
      return null;
    }

    return { email: payload.email };
  } catch {
    return null;
  }
}

export function getTokenExpiryDate(): Date {
  const match = JWT_EXPIRES_IN_RAW.match(/^(\d+)([dhms])$/);
  const expiresAt = new Date();

  if (!match) {
    expiresAt.setDate(expiresAt.getDate() + 7);
    return expiresAt;
  }

  const value = parseInt(match[1], 10);
  const unit = match[2];

  switch (unit) {
    case "d":
      expiresAt.setDate(expiresAt.getDate() + value);
      break;
    case "h":
      expiresAt.setHours(expiresAt.getHours() + value);
      break;
    case "m":
      expiresAt.setMinutes(expiresAt.getMinutes() + value);
      break;
    case "s":
      expiresAt.setSeconds(expiresAt.getSeconds() + value);
      break;
  }

  return expiresAt;
}
