import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { hashPassword } from "better-auth/crypto";
import { adminAuthPost } from "@/server/auth/http";
import { requireAdmin } from "@/server/auth/guard";

const memory = vi.hoisted(() => ({
  user: [] as Array<Record<string, unknown>>,
  account: [] as Array<Record<string, unknown>>,
  session: [] as Array<Record<string, unknown>>,
  verification: [] as Array<Record<string, unknown>>,
}));

// Exercise the actual pinned library and our options without needing a DB.
// The separate MariaDB suite uses the actual Prisma adapter.
vi.mock("better-auth/adapters/prisma", async () => {
  const { memoryAdapter } = await import("better-auth/adapters/memory");
  return { prismaAdapter: () => memoryAdapter(memory) };
});
vi.mock("@/server/database/client", () => ({
  getDatabase: () => ({
    user: { findUnique: async () => memory.user[0] },
    session: { deleteMany: async ({ where }: { where: { token: string } }) => {
      memory.session = memory.session.filter((row) => row.token !== where.token);
    } },
  }),
}));
vi.mock("@/server/auth/rate-limit", () => ({ consumeLoginAttempt: async () => true }));

const origin = "https://academy.example";
const email = "owner@example.invalid";
const password = randomBytes(24).toString("hex");
function request(path: string, body: unknown = {}, cookie = "") {
  return new Request(origin + "/api/auth/" + path, {
    method: "POST", headers: { origin, "content-type": "application/json", cookie },
    body: JSON.stringify(body),
  });
}

beforeAll(async () => {
  vi.stubEnv("APP_BASE_URL", origin);
  vi.stubEnv("BETTER_AUTH_SECRET", randomBytes(32).toString("hex"));
  vi.stubEnv("AUTH_RATE_LIMIT_SECRET", randomBytes(32).toString("hex"));
  const now = new Date();
  memory.user.push({
    id: "owner", name: "Synthetic owner", email, isActive: true,
    emailVerified: false, image: null, createdAt: now, updatedAt: now,
  });
  memory.account.push({
    id: "credential", providerId: "credential", accountId: "owner", userId: "owner",
    password: await hashPassword(password), createdAt: now, updatedAt: now,
  });
});
afterAll(() => { vi.unstubAllEnvs(); });

describe("Better Auth library behavior", () => {
  it("creates a secure cookie, verifies live account, rejects deactivation and revokes session", async () => {
    expect((await adminAuthPost(request("sign-in/email", { email, password: "wrong" }))).status).toBe(401);

    const login = await adminAuthPost(request("sign-in/email", { email, password }));
    expect(login.status).toBe(200);
    expect(await login.json()).toEqual({ ok: true });
    const cookies = login.headers.getSetCookie();
    const token = cookies.find((value) => value.includes("session_token="));
    expect(token).toMatch(/HttpOnly/i);
    expect(token).toMatch(/Secure/i);
    expect(token).toMatch(/SameSite=Lax/i);
    const headers = new Headers({ cookie: cookies.map((value) => value.split(";")[0]).join("; ") });
    expect(memory.session).toHaveLength(1);
    expect(memory.session[0].ipAddress).toBeNull();
    expect(memory.session[0].userAgent).toBeNull();
    expect(await requireAdmin(headers)).toEqual({ id: "owner", name: "Synthetic owner" });

    memory.user[0].isActive = false;
    await expect(requireAdmin(headers)).rejects.toThrow("UNAUTHENTICATED");
    expect((await adminAuthPost(request("sign-in/email", { email, password }))).status).toBe(401);
    memory.user[0].isActive = true;

    const logout = await adminAuthPost(request("sign-out", {}, headers.get("cookie") ?? ""));
    expect(logout.status).toBe(200);
    expect(memory.session).toHaveLength(0);
    await expect(requireAdmin(headers)).rejects.toThrow("UNAUTHENTICATED");
  });
});
