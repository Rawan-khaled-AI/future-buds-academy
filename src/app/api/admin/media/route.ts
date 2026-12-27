import { handleMediaCollection } from "@/server/media/http";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const GET = handleMediaCollection;
export const POST = handleMediaCollection;
