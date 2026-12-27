import { adminAuthPost, privateResponse } from "@/server/auth/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET() {
  return privateResponse({ ok: false, error: { code: "NOT_FOUND" } }, 404);
}

export async function POST(request: Request) {
  return adminAuthPost(request);
}
