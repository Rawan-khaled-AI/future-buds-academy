import { readFileSync } from "node:fs";
import { parse } from "dotenv";

const origin = "http://localhost:3000";
try {
  if (parse(readFileSync(".env")).APP_BASE_URL !== origin) throw new Error("Unexpected local origin");

  const email = process.env.FUTURE_BUDS_ADMIN_EMAIL;
  const password = process.env.FUTURE_BUDS_ADMIN_PASSWORD;
  delete process.env.FUTURE_BUDS_ADMIN_EMAIL;
  delete process.env.FUTURE_BUDS_ADMIN_PASSWORD;
  if (!email || !password) throw new Error("Missing credentials");

  const request = (path, options = {}) => fetch(origin + path, {
    ...options, redirect: "error", signal: AbortSignal.timeout(30_000),
  });
  const assertStatus = (response, status, label) => {
    if (response.status !== status) throw new Error(label + " failed: HTTP " + response.status);
    console.log(label + ": HTTP " + status);
  };
  const login = (path, data, cookie = "") => request(path, {
    method: "POST",
    headers: { origin, "content-type": "application/json", ...(cookie ? { cookie } : {}) },
    body: JSON.stringify(data),
  });

  assertStatus(await request("/api/admin/session"), 401, "Anonymous access denied");
  assertStatus(await login("/api/auth/sign-up/email", {}), 404, "Public sign-up denied");
  const response = await login("/api/auth/sign-in/email", { email, password });
  assertStatus(response, 200, "Admin sign-in");
  const data = await response.json();
  if (data.ok !== true || Object.keys(data).length !== 1) throw new Error("Unexpected login response");
  const cookies = response.headers.getSetCookie();
  if (!cookies.some((value) => value.includes("session_token=") && /HttpOnly/i.test(value))) {
    throw new Error("Expected HttpOnly session cookie");
  }
  const cookie = cookies.map((value) => value.split(";")[0]).join("; ");
  assertStatus(await request("/api/admin/session", { headers: { cookie } }), 200, "Protected admin session");
  assertStatus(await login("/api/auth/sign-out", {}, cookie), 200, "Sign-out");
  assertStatus(await request("/api/admin/session", { headers: { cookie } }), 401, "Revoked session denied");
  console.log("Local authentication smoke test passed. No credentials or tokens printed.");
} catch {
  console.error("Local authentication smoke test failed. Review the last completed step; no credentials or tokens printed.");
  process.exitCode = 1;
} finally {
  delete process.env.FUTURE_BUDS_ADMIN_EMAIL;
  delete process.env.FUTURE_BUDS_ADMIN_PASSWORD;
}
