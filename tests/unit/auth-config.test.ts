import { describe, expect, it } from "vitest";
import { parseAuthConfiguration } from "@/server/auth/config";
const secrets = { BETTER_AUTH_SECRET: "a".repeat(64), AUTH_RATE_LIMIT_SECRET: "b".repeat(64) };

describe("authentication environment", () => {
  it("allows HTTP only for local development", () => {
    expect(parseAuthConfiguration({ ...secrets, APP_BASE_URL: "http://localhost:3000" }).secure).toBe(false);
    expect(parseAuthConfiguration({ ...secrets, APP_BASE_URL: "https://academy.example" }).secure).toBe(true);
  });

  it.each(["http://academy.example", "https://academy.example/path", "https://user:pass@academy.example",
    "https://academy.example/?query=1", "not-an-origin", undefined])("rejects unsafe origins: %s", (APP_BASE_URL) => {
    expect(() => parseAuthConfiguration({ ...secrets, APP_BASE_URL })).toThrow(/^Invalid authentication configuration$/);
  });

  it("requires separate 32-byte secrets", () => {
    const config = { ...secrets, APP_BASE_URL: "https://academy.example" };
    expect(() => parseAuthConfiguration({ ...config, BETTER_AUTH_SECRET: "short" })).toThrow("Invalid authentication configuration");
    expect(() => parseAuthConfiguration({ ...config, AUTH_RATE_LIMIT_SECRET: secrets.BETTER_AUTH_SECRET })).toThrow("Invalid authentication configuration");
  });
});
