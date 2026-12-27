import { beforeEach, describe, expect, it, vi } from "vitest";
import { adminAuthPost } from "@/server/auth/http";
import { getAuth } from "@/server/auth/auth";
import { consumeLoginAttempt } from "@/server/auth/rate-limit";

const handler = vi.hoisted(() => vi.fn<(request: Request) => Promise<Response>>());
vi.mock("@/server/auth/auth", () => ({ getAuth: vi.fn(() => ({ handler })) }));
vi.mock("@/server/auth/config", () => ({ getAuthConfiguration: () => ({ origin: "https://academy.example" }) }));
vi.mock("@/server/auth/rate-limit", () => ({ consumeLoginAttempt: vi.fn() }));

function request(path: string, body: unknown = {}, origin = "https://academy.example") {
  return new Request("https://academy.example/api/auth/" + path, {
    method: "POST", headers: { origin, "content-type": "application/json" }, body: JSON.stringify(body),
  });
}

beforeEach(() => {
  handler.mockReset();
  vi.mocked(consumeLoginAttempt).mockResolvedValue(true);
});

describe("admin authentication HTTP boundary", () => {
  it.each(["sign-up/email", "change-password", "delete-user", "get-session"])("blocks %s", async (path) => {
    expect((await adminAuthPost(request(path))).status).toBe(404);
    expect(getAuth).not.toHaveBeenCalled();
  });

  it("blocks cross-origin sign-in", async () => {
    expect((await adminAuthPost(request("sign-in/email", {}, "https://evil.example"))).status).toBe(403);
    expect(consumeLoginAttempt).not.toHaveBeenCalled();
  });

  it("fails closed when login attempts are exhausted", async () => {
    vi.mocked(consumeLoginAttempt).mockResolvedValue(false);
    const response = await adminAuthPost(request("sign-in/email"));
    expect(response.status).toBe(429);
    expect(response.headers.get("retry-after")).toBe("60");
    expect(handler).not.toHaveBeenCalled();
  });

  it("rejects attempted extra privilege or callback fields", async () => {
    const response = await adminAuthPost(request("sign-in/email", {
      email: "owner@example.com", password: "sample", isActive: true, callbackURL: "https://evil.example",
    }));
    expect(response.status).toBe(400);
    expect(handler).not.toHaveBeenCalled();
  });

  it("rejects oversized payloads", async () => {
    const response = await adminAuthPost(request("sign-in/email", { password: "x".repeat(5000) }));
    expect(response.status).toBe(400);
    expect(handler).not.toHaveBeenCalled();
  });

  it("keeps cookies but never returns the authentication library token or user", async () => {
    const cookies = new Headers();
    cookies.append("Set-Cookie", "future-buds.session_token=synthetic; HttpOnly; Secure; SameSite=Lax");
    handler.mockResolvedValue(Response.json({ token: "private-token", user: { email: "private" } }, { headers: cookies }));
    const response = await adminAuthPost(request("sign-in/email", { email: "OWNER@example.com", password: "sample" }));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    expect(response.headers.getSetCookie()).toHaveLength(1);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("x-robots-tag")).toContain("noindex");
    expect(await handler.mock.calls[0][0].json()).toEqual({
      email: "owner@example.com", password: "sample", rememberMe: true,
    });
  });

  it("does not reveal invalid-account or invalid-password details", async () => {
    handler.mockResolvedValue(Response.json({ message: "private" }, { status: 401 }));
    const response = await adminAuthPost(request("sign-in/email", { email: "owner@example.com", password: "sample" }));
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ ok: false, error: { code: "UNAUTHENTICATED" } });
  });
});
