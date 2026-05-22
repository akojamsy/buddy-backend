import { z } from "zod";

const emailSchema = z
  .string({ message: "Email is required" })
  .trim()
  .min(1, "Email is required")
  .toLowerCase()
  .email("Email must be a valid email address");

const passwordSchema = z
  .string({ message: "Password is required" })
  .min(8, "Password must be at least 8 characters")
  .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
  .regex(/[a-z]/, "Password must contain at least one lowercase letter")
  .regex(/[0-9]/, "Password must contain at least one number")
  .regex(
    /[^A-Za-z0-9]/,
    "Password must contain at least one special character",
  );

export const registerSchema = z.object({
  first_name: z
    .string({ message: "First name is required" })
    .trim()
    .min(2, "First name must be at least 2 characters"),
  last_name: z
    .string({ message: "Last name is required" })
    .trim()
    .min(2, "Last name must be at least 2 characters"),
  email: emailSchema,
  password: passwordSchema,
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z
    .string({ message: "Password is required" })
    .min(1, "Password is required"),
});

export const verifyOtpSchema = z.object({
  otp: z
    .string({ message: "OTP is required" })
    .trim()
    .min(1, "OTP is required")
    .regex(/^\d{4}$/, "OTP must be a 4-digit code"),
  email: emailSchema.optional(),
});

export const resendOtpSchema = z.object({
  email: emailSchema,
});

export function formatZodErrors(
  error: z.ZodError,
): Record<string, string[]> {
  const errors: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "body";
    if (!errors[key]) {
      errors[key] = [];
    }
    errors[key].push(issue.message);
  }
  return errors;
}

export function formatZodValidationMessage(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Invalid request";
}
