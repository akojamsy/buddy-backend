import { NextRequest } from "next/server";
import { errorResponse, successResponse } from "@/lib/api/response";
import { parseJsonBody } from "@/lib/api/handler";
import { resendOtpSchema } from "@/lib/validation/admin";
import { resendOtp } from "@/lib/services/admin.service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const parsed = await parseJsonBody(request, resendOtpSchema);
    if (!parsed.ok) {
      return parsed.response;
    }

    const result = await resendOtp(parsed.data);

    if (!result.ok) {
      return errorResponse("No account found with this email", 404);
    }

    return successResponse(
      { otp: result.data.otp },
      "OTP resent successfully",
    );
  } catch (error) {
    console.error("[POST /api/admin/resend-otp]", error);
    return errorResponse("Internal server error", 500);
  }
}
