import { randomBytes, randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { hashPassword } from "better-auth/crypto";
import { getDatabase } from "@/server/database/client";
import { getDatabaseConfiguration } from "@/server/database/config";
import { adminAuthPost } from "@/server/auth/http";
import { GET } from "@/app/api/admin/session/route";
import { consumeLoginAttempt, loginBucketKey } from "@/server/auth/rate-limit";

const config = getDatabaseConfiguration();
if (process.env.FUTURE_BUDS_DB_TEST_TARGET !== "mariadb" || config.host !== "127.0.0.1" ||
    config.port !== 3307 || config.database !== "future_buds_dev" ||
    config.user !== "future_buds_app" || config.ssl) throw new Error("Refusing non-local auth tests");

const origin = "https://academy.example";
const rateSecret = randomBytes(32).toString("hex");
const id = randomUUID();
const email = id + "@example.invalid";
const password = randomBytes(24).toString("hex");
const db = getDatabase();
let created = false;
let cookie = "";

function authRequest(path: string, body: unknown = {}, session = "") {
  return new Request(origin + "/api/auth/" + path, {
    method: "POST", headers: { origin, "content-type": "application/json", cookie: session },
    body: JSON.stringify(body),
  });
}

function sessionRequest(session = "") {
  return new Request(origin + "/api/admin/session", { headers: { cookie: session } });
}

beforeAll(async () => {
  vi.stubEnv("APP_BASE_URL", origin);
  vi.stubEnv("BETTER_AUTH_SECRET", randomBytes(32).toString("hex"));
  vi.stubEnv("AUTH_RATE_LIMIT_SECRET", rateSecret);
  const hash = await hashPassword(password);
  await db.user.create({ data: {
    id, email, name: "Synthetic admin", isActive: true,
    accounts: { create: { id: randomUUID(), providerId: "credential", accountId: id, password: hash } },
  } });
  created = true;
});

afterAll(async () => {
  try {
    if (created) await db.user.delete({ where: { id } });
    await db.rateLimitBucket.deleteMany({ where: { scope: "LOGIN", keyHash: loginBucketKey(rateSecret) } });
  } finally {
    await db.$disconnect();
    vi.unstubAllEnvs();
  }
});

describe("admin authentication against local MariaDB", () => {
  it("denies public sign-up, anonymous access and wrong passwords", async () => {
    expect((await adminAuthPost(authRequest("sign-up/email", { email, password }))).status).toBe(404);
    expect((await GET(sessionRequest())).status).toBe(401);
    expect((await adminAuthPost(authRequest("sign-in/email", { email, password: "incorrect" }))).status).toBe(401);
  });

  it("creates a secure database session, enforces deactivation and revokes on sign-out", async () => {
    const response = await adminAuthPost(authRequest("sign-in/email", { email, password }));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    const cookies = response.headers.getSetCookie();
    const sessionCookie = cookies.find((value) => value.includes("session_token="));
    expect(sessionCookie).toMatch(/HttpOnly/i);
    expect(sessionCookie).toMatch(/Secure/i);
    expect(sessionCookie).toMatch(/SameSite=Lax/i);
    cookie = cookies.map((value) => value.split(";")[0]).join("; ");
    const active = await db.session.findMany({ where: { userId: id } });
    expect(active).toHaveLength(1);
    expect(active[0].ipAddress).toBeNull();
    expect(active[0].userAgent).toBeNull();
    expect((await GET(sessionRequest(cookie))).status).toBe(200);

    await db.user.update({ where: { id }, data: { isActive: false } });
    expect((await GET(sessionRequest(cookie))).status).toBe(401);
    expect((await adminAuthPost(authRequest("sign-in/email", { email, password }))).status).toBe(401);

    await db.user.update({ where: { id }, data: { isActive: true } });
    expect((await adminAuthPost(authRequest("sign-out", {}, cookie))).status).toBe(200);
    expect(await db.session.count({ where: { userId: id } })).toBe(0);
    expect((await GET(sessionRequest(cookie))).status).toBe(401);
  });

  it("atomically admits only ten login attempts in one window", async () => {
    const future = new Date(Date.now() + 120_000);
    // Separate synthetic window, same ephemeral test secret. Never use real credentials.
    const results = await Promise.all(Array.from({ length: 12 }, () => consumeLoginAttempt(future)));
    expect(results.filter(Boolean)).toHaveLength(10);
    expect(results.filter((value) => !value)).toHaveLength(2);
  });
});
