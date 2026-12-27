import "server-only";
import { z } from "zod";
import { AppError } from "@/lib/app-error";
import { requireAdmin } from "@/server/auth/guard";
import { getAuthConfiguration } from "@/server/auth/config";
import { toErrorResponse } from "@/server/http/error-response";
import { toDatabaseError } from "@/server/database/errors";
import { idSchema, localeSchema } from "@/server/content/schemas";
import { registrationSchema, inquirySchema, searchSchema } from "./schemas";
import { currentPrivacy, publicWhatsApp, submitRegistration, submitInquiry } from "./public";
import { listRequests, mutateRequest, overview, listTemplates, saveTemplate, listPolicies, publishPolicy } from "./admin";

function parse<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (!result.success) throw new AppError("VALIDATION_ERROR");
  return result.data;
}
function query(request: Request) {
  const entries = [...new URL(request.url).searchParams.entries()];
  if (entries.length > 8 || new Set(entries.map(([key]) => key)).size !== entries.length)
    throw new AppError("VALIDATION_ERROR");
  return Object.fromEntries(entries);
}
function response(value: unknown, status = 200) {
  return Response.json(value, {status, headers: {"Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow", "Referrer-Policy": "no-referrer"}});
}
function failure(error: unknown) {
  const res = toErrorResponse(toDatabaseError(error));
  res.headers.set("X-Robots-Tag", "noindex, nofollow");
  res.headers.set("Referrer-Policy", "no-referrer");
  if (res.status === 429) res.headers.set("Retry-After", "600");
  return res;
}
function checkOrigin(request: Request) {
  if (request.headers.get("origin") !== getAuthConfiguration().origin) throw new AppError("FORBIDDEN");
}
async function readJson(request: Request, maxBytes: number) {
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get("content-type") || "") ||
    Number(request.headers.get("content-length")) > maxBytes || !request.body) throw new AppError("VALIDATION_ERROR");
  const reader = request.body.getReader();
  const decoder = new TextDecoder("utf-8", {fatal: true});
  let bytes = 0;
  let value = "";
  try {
    for (;;) {
      const chunk = await reader.read();
      if (chunk.done) break;
      bytes += chunk.value.byteLength;
      if (bytes > maxBytes) {
        await reader.cancel();
        throw new AppError("VALIDATION_ERROR");
      }
      value += decoder.decode(chunk.value, {stream: true});
    }
    return JSON.parse(value + decoder.decode()) as unknown;
  } catch {
    throw new AppError("VALIDATION_ERROR");
  } finally {
    reader.releaseLock();
  }
}
const empty = z.object({}).strict();
const localeQuery = z.object({locale: localeSchema.default("ar")}).strict();
const defaultSearch = searchSchema.parse({action: "search"});

export async function handlePublicRequest(request: Request, resource: string) {
  try {
    if (request.method === "GET") {
      const {locale} = parse(localeQuery, query(request));
      if (resource === "privacy") return response({policy: await currentPrivacy(locale)});
      if (resource === "whatsapp") return response(await publicWhatsApp(locale));
      throw new AppError("NOT_FOUND");
    }
    if (request.method !== "POST" || !["registrations", "inquiries"].includes(resource)) throw new AppError("NOT_FOUND");
    checkOrigin(request);
    parse(empty, query(request));
    const body = await readJson(request, 32 * 1024);
    if (resource === "registrations") await submitRegistration(parse(registrationSchema, body));
    else await submitInquiry(parse(inquirySchema, body));
    // Identical acknowledgment for initial and repeated submission. No PII or ID.
    return response({ok: true});
  } catch (error) { return failure(error); }
}

export async function handleAdminRequest(request: Request, resource: string) {
  try {
    const admin = await requireAdmin(request.headers);
    if (request.method === "GET") {
      if (resource === "registrations" || resource === "inquiries") {
        const {id} = parse(z.object({id: idSchema.optional()}).strict(), query(request));
        const result = await listRequests(resource, defaultSearch, id);
        if (id && !result.total) throw new AppError("NOT_FOUND");
        return response(result);
      }
      parse(empty, query(request));
      if (resource === "overview") return response(await overview());
      if (resource === "templates") return response(await listTemplates());
      if (resource === "privacy") return response(await listPolicies());
      throw new AppError("NOT_FOUND");
    }
    if (request.method !== "POST") throw new AppError("NOT_FOUND");
    checkOrigin(request);
    parse(empty, query(request));
    const body = await readJson(request, resource === "privacy" ? 128 * 1024 : 32 * 1024);
    if (resource === "templates") return response(await saveTemplate(admin.id, body));
    if (resource === "privacy") return response(await publishPolicy(admin.id, body), 201);
    if (resource !== "registrations" && resource !== "inquiries") throw new AppError("NOT_FOUND");
    const {action} = parse(z.object({action: z.string()}), body);
    if (action === "search") return response(await listRequests(resource, parse(searchSchema, body)));
    return response(await mutateRequest(admin.id, resource, body));
  } catch (error) { return failure(error); }
}
