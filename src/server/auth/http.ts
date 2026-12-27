import "server-only";

import { z } from "zod";
import { AppError } from "@/lib/app-error";
import { toErrorResponse } from "@/server/http/error-response";
import { getDatabase } from "@/server/database/client";
import { getAuth } from "./auth";
import { getAuthConfiguration } from "./config";
import { consumeLoginAttempt } from "./rate-limit";

const loginSchema = z.object({
  email: z.email().max(254).transform((value) => value.toLowerCase()),
  password: z.string().min(1).max(128),
}).strict();

export function privateResponse(body: unknown, status = 200, cookies: string[] = []) {
  const headers = new Headers({
    "Cache-Control": "no-store",
    "X-Robots-Tag": "noindex, nofollow",
  });
  for (const cookie of cookies) headers.append("Set-Cookie", cookie);
  return Response.json(body, { status, headers });
}

export function isSameOrigin(request: Request, origin: string) {
  return request.headers.get("origin") === origin;
}

async function readSmallJson(request: Request): Promise<unknown> {
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get("content-type") ?? "")) {
    throw new AppError("VALIDATION_ERROR");
  }
  if (Number(request.headers.get("content-length")) > 4096 || !request.body) {
    throw new AppError("VALIDATION_ERROR");
  }
  const reader = request.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let total = 0;
  let text = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > 4096) {
        await reader.cancel();
        throw new AppError("VALIDATION_ERROR");
      }
      text += decoder.decode(value, { stream: true });
    }
    return JSON.parse(text + decoder.decode());
  } catch {
    throw new AppError("VALIDATION_ERROR");
  } finally {
    reader.releaseLock();
  }
}

export async function adminAuthPost(request: Request): Promise<Response> {
  const path = new URL(request.url).pathname;
  if (path !== "/api/auth/sign-in/email" && path !== "/api/auth/sign-out") {
    return privateResponse({ ok: false, error: { code: "NOT_FOUND" } }, 404);
  }

  try {
    const { origin } = getAuthConfiguration();
    if (!isSameOrigin(request, origin)) throw new AppError("FORBIDDEN");

    let body: Record<string, unknown> = {};
    if (path.endsWith("/sign-in/email")) {
      if (!(await consumeLoginAttempt())) {
        const response = privateResponse({ ok: false, error: { code: "RATE_LIMITED" } }, 429);
        response.headers.set("Retry-After", "60");
        return response;
      }
      const parsed = loginSchema.safeParse(await readSmallJson(request));
      if (!parsed.success) throw new AppError("VALIDATION_ERROR");
      body = { ...parsed.data, rememberMe: true };
    }

    // Fixed canonical origin/path and allowlisted headers/body. No callbacks,
    // bearer tokens, forwarded host or client-controlled extensions.
    const headers = new Headers({ origin, "content-type": "application/json" });
    const cookie = request.headers.get("cookie");
    if (cookie) headers.set("cookie", cookie);
    const auth = getAuth();
    if (path.endsWith("/sign-out")) {
      // Better Auth's sign-out treats database deletion as best effort.
      // Revoke the authenticated token ourselves before reporting success.
      const session = await auth.api.getSession({
        headers, query: { disableCookieCache: true },
      });
      if (session) {
        await getDatabase().session.deleteMany({ where: { token: session.session.token } });
      }
    }
    const response = await auth.handler(new Request(new URL(path, origin), {
      method: "POST", headers, body: JSON.stringify(body),
    }));

    if (!response.ok) {
      // Better Auth may return private messages; never forward its body.
      if (response.status >= 500) throw new AppError("SERVICE_UNAVAILABLE");
      return privateResponse({ ok: false, error: { code: "UNAUTHENTICATED" } }, 401);
    }

    return privateResponse({ ok: true }, 200, response.headers.getSetCookie());
  } catch (error) {
    const response = toErrorResponse(error instanceof AppError ? error : new AppError("SERVICE_UNAVAILABLE"));
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
    return response;
  }
}
