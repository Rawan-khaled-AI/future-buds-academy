import { handlePublicRequest } from "@/server/requests/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Context = { params: Promise<{resource: string}> };
async function handle(request: Request, context: Context) {
  return handlePublicRequest(request, (await context.params).resource);
}
export const GET = handle;
export const POST = handle;
