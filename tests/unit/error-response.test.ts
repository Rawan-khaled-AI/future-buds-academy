import { describe, expect, it, vi } from "vitest";
import { AppError, errorStatus } from "@/lib/app-error";
import { toErrorResponse } from "@/server/http/error-response";

describe("public error contract", () => {
  it.each(Object.entries(errorStatus))("maps %s to HTTP %s", async (key, status) => {
    const code = key as keyof typeof errorStatus;
    const logger = vi.spyOn(console, "error").mockImplementation(() => {});
    const response = toErrorResponse(new AppError(code));
    expect(response.status).toBe(status);
    expect(response.headers.get("cache-control")).toBe("no-store");
    const body = await response.json();
    expect(body).toEqual({
      ok: false,
      error: { code, requestId: response.headers.get("x-request-id") },
    });
    expect(body.error.requestId).toMatch(/^[a-f0-9-]{36}$/);
    expect(logger).toHaveBeenCalledTimes(status >= 500 ? 1 : 0);
  });

  it("keeps raw exceptions out of logs and responses", async () => {
    const logger = vi.spyOn(console, "error").mockImplementation(() => {});
    const response = toErrorResponse(new Error("synthetic-private-value"));
    const body = await response.text();

    expect(response.status).toBe(500);
    expect(body).not.toContain("synthetic-private-value");
    const output = String(logger.mock.calls[0]?.[0]);
    expect(output).not.toContain("synthetic-private-value");
    expect(JSON.parse(output)).toMatchObject({
      level: "error",
      operation: "request.handle",
      code: "INTERNAL_ERROR",
      requestId: response.headers.get("x-request-id"),
    });
  });
});
