import { NextRequest } from "next/server";
import { errorResponse, successResponse } from "@/lib/api/response";
import { parseJsonBody } from "@/lib/api/handler";
import { loginSchema } from "@/lib/validation/admin";
import { loginAdmin } from "@/lib/services/admin.service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const parsed = await parseJsonBody(request, loginSchema);
    if (!parsed.ok) {
      return parsed.response;
    }

    const result = await loginAdmin(parsed.data);

    if (!result.ok) {
      return errorResponse("Invalid email or password", 401);
    }

    return successResponse(result.data, "Login successful");
  } catch (error) {
    console.error("[POST /api/admin/login]", error);
    return errorResponse("Internal server error", 500);
  }
}
