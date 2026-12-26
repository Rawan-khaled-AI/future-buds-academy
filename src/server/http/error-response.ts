import "server-only";

import { randomUUID } from "node:crypto";
import { errorStatus, getErrorCode } from "@/lib/app-error";
import { logFailure } from "@/server/observability/logger";

/**
 * Safe public response for a route handler's catch branch.
 * Never serialize an exception, stack trace, request body, or rejected input.
 */
export function toErrorResponse(error: unknown): Response {
  const code = getErrorCode(error);
  const status = errorStatus[code];
  const requestId = randomUUID();

  if (status >= 500) {
    logFailure({ operation: "request.handle", code, requestId });
  }

  return Response.json(
    { ok: false, error: { code, requestId } },
    {
      status,
      headers: {
        "Cache-Control": "no-store",
        "X-Request-ID": requestId,
      },
    },
  );
}
