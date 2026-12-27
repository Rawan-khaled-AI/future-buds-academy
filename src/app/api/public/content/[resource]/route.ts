import { handlePublicContent } from "@/server/content/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request, context: { params: Promise<{ resource: string }> }) {
  return handlePublicContent(request, (await context.params).resource);
}
