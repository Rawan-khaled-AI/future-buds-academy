import { handleAdminContent } from "@/server/content/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ resource: string }> };
async function handle(request: Request, context: Context) {
  return handleAdminContent(request, (await context.params).resource);
}
export const GET = handle;
export const POST = handle;
export const PUT = handle;
export const PATCH = handle;
