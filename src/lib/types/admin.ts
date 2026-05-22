export type AdminDocument = {
  first_name: string;
  last_name: string;
  email: string;
  password_hash: string;
  otp: number;
  otp_expires_at: FirebaseFirestore.Timestamp;
  otp_verified: boolean;
  created_at: FirebaseFirestore.Timestamp;
  updated_at: FirebaseFirestore.Timestamp;
};

export type AdminSessionDocument = {
  email: string;
  token: string;
  created_at: FirebaseFirestore.Timestamp;
  expires_at: FirebaseFirestore.Timestamp;
};

export type AuthResponseData = {
  token: string;
  otp: number;
};

export type OtpVerifyStatus = "valid" | "expired" | "invalid";
