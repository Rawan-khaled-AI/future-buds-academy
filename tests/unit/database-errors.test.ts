import { describe, expect, it } from "vitest";
import { Prisma } from "@/generated/prisma/client";
import { AppError } from "@/lib/app-error";
import { toDatabaseError } from "@/server/database/errors";

describe("database errors", () => {
  it.each([
    ["P2002", "CONFLICT"], ["P2003", "CONFLICT"], ["P2025", "NOT_FOUND"],
    ["P1001", "SERVICE_UNAVAILABLE"], ["P2024", "SERVICE_UNAVAILABLE"],
    ["P2037", "SERVICE_UNAVAILABLE"], ["P2010", "INTERNAL_ERROR"],
  ])("maps %s to %s without retaining details", (code, expected) => {
    const result = toDatabaseError(new Prisma.PrismaClientKnownRequestError("private-sql", {
      code, clientVersion: "7.10.1", meta: { value: "private-data" },
    }));
    expect(result).toBeInstanceOf(AppError);
    expect(result.code).toBe(expected);
    expect(result.message).not.toContain("private");
    expect(result).not.toHaveProperty("meta");
    expect(result.cause).toBeUndefined();
  });

  it("maps known initialization failures", () => {
    const error = new Prisma.PrismaClientInitializationError("private", "7.10.1", "P1000");
    expect(toDatabaseError(error).code).toBe("SERVICE_UNAVAILABLE");
  });

  it("preserves existing safe errors and rejects unrelated error codes", () => {
    const safe = new AppError("FORBIDDEN");
    expect(toDatabaseError(safe)).toBe(safe);
    expect(toDatabaseError({ code: "P2002" }).code).toBe("INTERNAL_ERROR");
    expect(toDatabaseError(new Error("secret")).code).toBe("INTERNAL_ERROR");
  });
});
