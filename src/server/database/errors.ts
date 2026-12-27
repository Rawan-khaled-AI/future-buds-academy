import "server-only";

import { Prisma } from "@/generated/prisma/client";
import { AppError } from "@/lib/app-error";

const unavailableCodes = new Set([
  "P1000", "P1001", "P1002", "P1008", "P1017", "P2024", "P2037",
]);

/**
 * Use only inside a database operation's catch branch, after authorization.
 * No original message, metadata, input, cause or SQL is attached.
 */
export function toDatabaseError(error: unknown): AppError {
  if (error instanceof AppError) return error;

  const code = error instanceof Prisma.PrismaClientKnownRequestError
    ? error.code
    : error instanceof Prisma.PrismaClientInitializationError
      ? error.errorCode
      : undefined;

  if (code && unavailableCodes.has(code)) return new AppError("SERVICE_UNAVAILABLE");
  if (code === "P2002" || code === "P2003") return new AppError("CONFLICT");
  if (code === "P2025") return new AppError("NOT_FOUND");

  return new AppError("INTERNAL_ERROR");
}
