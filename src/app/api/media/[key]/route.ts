import { handlePublicMedia } from "@/server/media/http";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(request: Request, context: {params: Promise<{key: string}>}) {
  return handlePublicMedia(request, (await context.params).key);
}
