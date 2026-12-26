export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Liveness only. Database/readiness checks will be introduced separately. */
export function GET(): Response {
  return Response.json(
    { status: "ok" },
    { headers: { "Cache-Control": "no-store" } },
  );
}
