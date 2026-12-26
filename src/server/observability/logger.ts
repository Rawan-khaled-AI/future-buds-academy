import "server-only";

import type { ErrorCode } from "@/lib/app-error";

/** Extend this allowlist as actual feature operations are introduced. */
export type Operation = "request.handle";

interface FailureEvent {
  operation: Operation;
  code: ErrorCode;
  requestId: string;
}

/** Only server-created identifiers and fixed operation/error codes belong here. */
export function logFailure(event: FailureEvent): void {
  console.error(JSON.stringify({
    level: "error",
    timestamp: new Date().toISOString(),
    operation: event.operation,
    code: event.code,
    requestId: event.requestId,
  }));
}
