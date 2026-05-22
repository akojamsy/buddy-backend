import { successResponse, errorResponse } from "@/lib/api/response";
import { getFirebaseConfigStatus } from "@/lib/firebase/credentials";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const firebase = getFirebaseConfigStatus();
  const jwtConfigured = Boolean(process.env.JWT_SECRET?.trim());

  const missing = [
    ...firebase.missing,
    ...(jwtConfigured ? [] : ["JWT_SECRET"]),
  ];

  if (missing.length > 0) {
    return errorResponse(
      `Missing environment variables: ${missing.join(", ")}`,
      503,
    );
  }

  return successResponse(
    {
      status: "ok",
      firebase: firebase.method,
    },
    "API is configured",
  );
}
