import { AppError } from "@/lib/app-error";
import { requireAdmin } from "@/server/auth/guard";
import { privateResponse } from "@/server/auth/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const admin = await requireAdmin(request.headers);
    return privateResponse({ ok: true, admin });
  } catch (error) {
    const unauthenticated = error instanceof AppError && error.code === "UNAUTHENTICATED";
    return privateResponse({
      ok: false, error: { code: unauthenticated ? "UNAUTHENTICATED" : "SERVICE_UNAVAILABLE" },
    }, unauthenticated ? 401 : 503);
  }
}
