import { checkDatabaseReadiness } from "@/server/database/readiness";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Connectivity only. Never expose versions, queries, credentials or exception details. */
export async function GET(): Promise<Response> {
  const ready = await checkDatabaseReadiness();

  return Response.json(
    { status: ready ? "ready" : "unavailable" },
    {
      status: ready ? 200 : 503,
      headers: {
        "Cache-Control": "no-store",
        "X-Robots-Tag": "noindex, nofollow",
      },
    },
  );
}
