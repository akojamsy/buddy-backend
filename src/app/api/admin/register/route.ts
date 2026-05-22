import { NextRequest } from "next/server";
import { errorResponse, successResponse } from "@/lib/api/response";
import { parseJsonBody } from "@/lib/api/handler";
import { registerSchema } from "@/lib/validation/admin";
import { registerAdmin } from "@/lib/services/admin.service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const parsed = await parseJsonBody(request, registerSchema);
    if (!parsed.ok) {
      return parsed.response;
    }

    const result = await registerAdmin(parsed.data);

    if (!result.ok) {
      if (result.code === "EMAIL_EXISTS") {
        return errorResponse("An account with this email already exists", 409);
      }
      return errorResponse("Registration failed", 500);
    }

    return successResponse(
      result.data,
      "Registration successful",
      201,
    );
  } catch (error) {
    console.error("[POST /api/admin/register]", error);
    return errorResponse("Internal server error", 500);
  }
}
