import { NextRequest } from "next/server";
import { errorResponse } from "@/lib/api/response";
import type { z } from "zod";
import {
  formatZodErrors,
  formatZodValidationMessage,
} from "@/lib/validation/admin";

export async function parseJsonBody<T extends z.ZodType>(
  request: NextRequest,
  schema: T,
): Promise<
  | { ok: true; data: z.infer<T> }
  | { ok: false; response: ReturnType<typeof errorResponse> }
> {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return {
      ok: false,
      response: errorResponse("Invalid JSON body", 400),
    };
  }

  const result = schema.safeParse(body);

  if (!result.success) {
    return {
      ok: false,
      response: errorResponse(
        formatZodValidationMessage(result.error),
        400,
        formatZodErrors(result.error),
      ),
    };
  }

  return { ok: true, data: result.data };
}
