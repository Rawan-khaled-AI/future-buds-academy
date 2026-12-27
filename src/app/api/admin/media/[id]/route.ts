import { handleMediaItem } from "@/server/media/http";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Context = {params: Promise<{id: string}>};
async function handle(request: Request, context: Context) {
  return handleMediaItem(request, (await context.params).id);
}
export const GET = handle;
export const POST = handle;
