import { describe, expect, it } from "vitest";
import { parseServerEnvironment } from "@/config/env-schema";

describe("server environment", () => {
  it("allows a build before production configuration exists", () => {
    expect(parseServerEnvironment({ NODE_ENV: "production" })).toEqual({
      NODE_ENV: "production",
    });
  });

  it("normalizes an explicitly configured origin", () => {
    expect(parseServerEnvironment({
      NODE_ENV: "development",
      APP_BASE_URL: "https://academy.example/",
    }).APP_BASE_URL).toBe("https://academy.example");
  });

  it.each([
    "",
    "not-a-url",
    "ftp://academy.example",
    "https://user:secret@academy.example",
    "https://academy.example/private",
    "https://academy.example/?private=value",
    "https://academy.example/#fragment",
  ])("rejects invalid origins without exposing values", (value) => {
    expect(() => parseServerEnvironment({ APP_BASE_URL: value }))
      .toThrow(/^Invalid server configuration: APP_BASE_URL$/);
  });

  it("rejects an unsupported execution environment", () => {
    expect(() => parseServerEnvironment({ NODE_ENV: "invalid" }))
      .toThrow("Invalid server configuration: NODE_ENV");
  });

  it("does not expose unrelated input", () => {
    const result = parseServerEnvironment({ DATABASE_URL: "synthetic-secret" });
    expect(result).not.toHaveProperty("DATABASE_URL");
    expect(Object.isFrozen(result)).toBe(true);
  });
});
