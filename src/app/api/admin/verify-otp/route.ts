import { NextRequest } from "next/server";
import { errorResponse, successResponse } from "@/lib/api/response";
import { parseJsonBody } from "@/lib/api/handler";
import { verifyOtpSchema } from "@/lib/validation/admin";
import {
  resolveEmailFromRequest,
  verifyOtp,
} from "@/lib/services/admin.service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const parsed = await parseJsonBody(request, verifyOtpSchema);
    if (!parsed.ok) {
      return parsed.response;
    }

    const email = await resolveEmailFromRequest(
      parsed.data.email,
      request.headers.get("authorization"),
    );

    if (!email) {
      return errorResponse(
        "Email is required. Provide email in the request body or a valid Bearer token in the Authorization header.",
        400,
      );
    }

    const { status } = await verifyOtp({
      email,
      otp: parsed.data.otp,
    });

    if (status === "valid") {
      return successResponse(
        { verified: true },
        "OTP verified successfully",
      );
    }

    if (status === "expired") {
      return errorResponse("OTP has expired. Please request a new one.", 410);
    }

    return errorResponse("Invalid OTP", 400);
  } catch (error) {
    console.error("[POST /api/admin/verify-otp]", error);
    return errorResponse("Internal server error", 500);
  }
}
