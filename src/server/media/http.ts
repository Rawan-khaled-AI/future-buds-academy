import "server-only";
import { z } from "zod";
import { AppError } from "@/lib/app-error";
import { requireAdmin } from "@/server/auth/guard";
import { getAuthConfiguration } from "@/server/auth/config";
import { toErrorResponse } from "@/server/http/error-response";
import { toDatabaseError } from "@/server/database/errors";
import { idSchema, localeSchema } from "@/server/content/schemas";
import { allowedMime, optimizeImage } from "./optimize";
import { MAX_INPUT_BYTES, MEDIA_MIME } from "./config";
import { altSchema, deleteSchema, linkSchema, listSchema, keySchema } from "./schemas";
import { listMedia, storeImage, updateAlt, linkImage, deleteImage, readImage, getBrand } from "./storage";

function parse<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (!result.success) throw new AppError("VALIDATION_ERROR");
  return result.data;
}
function query(request: Request) {
  const entries = [...new URL(request.url).searchParams.entries()];
  if (entries.length > 5 || new Set(entries.map(([k]) => k)).size !== entries.length)
    throw new AppError("VALIDATION_ERROR");
  return Object.fromEntries(entries);
}
const empty = z.object({}).strict();
function response(body: unknown, status = 200) {
  return Response.json(body, {status, headers: {"Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow"}});
}
function failure(error: unknown) {
  const result = toErrorResponse(toDatabaseError(error));
  result.headers.set("X-Robots-Tag", "noindex, nofollow");
  if (result.status === 429) result.headers.set("Retry-After", "5");
  return result;
}
function origin(request: Request) {
  if (request.headers.get("origin") !== getAuthConfiguration().origin) throw new AppError("FORBIDDEN");
}
async function bytes(request: Request, limit: number) {
  if (!request.body || Number(request.headers.get("content-length")) > limit) throw new AppError("VALIDATION_ERROR");
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const result = await reader.read();
      if (result.done) break;
      size += result.value.byteLength;
      if (size > limit) {
        await reader.cancel();
        throw new AppError("VALIDATION_ERROR");
      }
      chunks.push(result.value);
    }
    return Buffer.concat(chunks, size);
  } catch { throw new AppError("VALIDATION_ERROR"); }
  finally { reader.releaseLock(); }
}
async function json(request: Request) {
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get("content-type") ?? ""))
    throw new AppError("VALIDATION_ERROR");
  try { return JSON.parse(new TextDecoder("utf-8", {fatal: true}).decode(await bytes(request, 8192))) as unknown; }
  catch { throw new AppError("VALIDATION_ERROR"); }
}
function image(data: Uint8Array<ArrayBuffer>) {
  return new Response(data, {headers: {
    "Content-Type": MEDIA_MIME, "Content-Length": String(data.byteLength), "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff", "Content-Disposition": 'inline; filename="image.webp"',
    "Cross-Origin-Resource-Policy": "same-origin", "Referrer-Policy": "no-referrer",
  }});
}
// At most one decoder/upload allocation per Node process; database quota lock covers all processes.
let uploadBusy = false;
export async function handleMediaCollection(request: Request) {
  try {
    const admin = await requireAdmin(request.headers);
    if (request.method === "GET") {
      const {page, limit} = parse(listSchema, query(request));
      return response(await listMedia(page, limit));
    }
    if (request.method !== "POST") throw new AppError("NOT_FOUND");
    origin(request);
    parse(empty, query(request));
    const mime = request.headers.get("content-type")?.toLowerCase() ?? "";
    if (!allowedMime(mime) || request.headers.get("x-media-approved") !== "true") throw new AppError("VALIDATION_ERROR");
    if (uploadBusy) throw new AppError("RATE_LIMITED");
    uploadBusy = true;
    try {
      const result = await storeImage(admin.id, await optimizeImage(await bytes(request, MAX_INPUT_BYTES), mime));
      return response({ok: true, item: result}, 201);
    } finally { uploadBusy = false; }
  } catch (error) { return failure(error); }
}
export async function handleMediaItem(request: Request, key: string) {
  try {
    const admin = await requireAdmin(request.headers);
    const id = parse(idSchema, key);
    parse(empty, query(request));
    if (request.method === "GET") {
      const result = image(await readImage(id, true));
      result.headers.set("X-Robots-Tag", "noindex, nofollow");
      return result;
    }
    if (request.method !== "POST") throw new AppError("NOT_FOUND");
    origin(request);
    const body = await json(request);
    const {action} = parse(z.object({action: z.enum(["alt", "delete", "attach", "detach"])}), body);
    if (action === "alt") {
      const data = parse(altSchema, body);
      return response(await updateAlt(admin.id, id, data.altAr, data.altEn));
    }
    if (action === "delete") {
      parse(deleteSchema, body);
      return response(await deleteImage(admin.id, id));
    }
    const link = parse(linkSchema, body);
    if (link.target === "logo") throw new AppError("FORBIDDEN");
    return response(await linkImage(admin.id, id, link));
  } catch (error) { return failure(error); }
}
export async function handlePublicMedia(request: Request, key: string) {
  try {
    parse(empty, query(request));
    if (request.method !== "GET") throw new AppError("NOT_FOUND");
    return image(await readImage(parse(keySchema, key)));
  } catch (error) { return failure(error); }
}
export async function handleBrand(request: Request) {
  try {
    const {locale} = parse(z.object({locale: localeSchema.default("ar")}).strict(), query(request));
    return response(await getBrand(locale));
  } catch (error) { return failure(error); }
}
