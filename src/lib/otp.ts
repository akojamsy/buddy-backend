const OTP_EXPIRY_MINUTES = Number(process.env.OTP_EXPIRY_MINUTES ?? 10);

export function generateOtp(): number {
  return Math.floor(1000 + Math.random() * 9000);
}

export function getOtpExpiryDate(): Date {
  const expiresAt = new Date();
  expiresAt.setMinutes(expiresAt.getMinutes() + OTP_EXPIRY_MINUTES);
  return expiresAt;
}

export function isOtpExpired(expiresAt: Date | null | undefined): boolean {
  if (!expiresAt) {
    return true;
  }
  return new Date() > expiresAt;
}
