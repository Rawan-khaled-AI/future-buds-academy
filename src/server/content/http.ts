import "server-only";

import { z } from "zod";
import { AppError } from "@/lib/app-error";
import { requireAdmin } from "@/server/auth/guard";
import { getAuthConfiguration } from "@/server/auth/config";
import { toErrorResponse } from "@/server/http/error-response";
import { toDatabaseError } from "@/server/database/errors";
import { listAdminContent, saveAdminContent, changeTeacherPublication } from "./admin";
import { getPublicTaxonomy, listPublicCourses, listPublicTeachers, listPublicReviews, listPublicPage, getPublicContact } from "./public";
import { idSchema, localeSchema, pagingSchema, publicCourseQuerySchema, resourceSchema } from "./schemas";

function parse<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (!result.success) throw new AppError("VALIDATION_ERROR");
  return result.data;
}
function params(request: Request) {
  const entries = Array.from(new URL(request.url).searchParams.entries());
  if (entries.length > 12 || new Set(entries.map(([key]) => key)).size !== entries.length)
    throw new AppError("VALIDATION_ERROR");
  return Object.fromEntries(entries);
}
function response(body: unknown, status = 200) {
  return Response.json(body, { status, headers: {
    "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow",
  } });
}
function failure(error: unknown) {
  const result = toErrorResponse(toDatabaseError(error));
  result.headers.set("X-Robots-Tag", "noindex, nofollow");
  return result;
}

async function readContentJson(request: Request): Promise<unknown> {
  const maxBytes = 128 * 1024;
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get("content-type") ?? "") ||
      Number(request.headers.get("content-length")) > maxBytes || !request.body)
    throw new AppError("VALIDATION_ERROR");

  const reader = request.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let bytes = 0;
  let content = "";
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > maxBytes) {
        await reader.cancel();
        throw new AppError("VALIDATION_ERROR");
      }
      content += decoder.decode(value, { stream: true });
    }
    return JSON.parse(content + decoder.decode());
  } catch {
    throw new AppError("VALIDATION_ERROR");
  } finally {
    reader.releaseLock();
  }
}

export async function handleAdminContent(request: Request, name: string): Promise<Response> {
  try {
    const admin = await requireAdmin(request.headers);
    const resource = parse(resourceSchema, name);
    if (request.method === "GET") {
      const { id, ...query } = parse(pagingSchema.extend({ id: idSchema.optional() }), params(request));
      const result = await listAdminContent(resource, query, id);
      if (id && result.total === 0) throw new AppError("NOT_FOUND");
      return response(result);
    }
    if (request.method !== "POST" && request.method !== "PUT" && request.method !== "PATCH")
      return response({ ok: false, error: { code: "NOT_FOUND" } }, 405);
    if (request.headers.get("origin") !== getAuthConfiguration().origin)
      throw new AppError("FORBIDDEN");

    if (request.method === "PATCH") {
      if (resource !== "teachers") throw new AppError("FORBIDDEN");
      const { id } = parse(z.object({ id: idSchema }).strict(), params(request));
      const result = await changeTeacherPublication(admin.id, id, await readContentJson(request));
      return response({ ok: true, id: result.id });
    }

    const { id } = parse(z.object({ id: idSchema.optional() }).strict(), params(request));
    if ((request.method === "PUT" && !id) || (request.method === "POST" && id))
      throw new AppError("VALIDATION_ERROR");

    const result = await saveAdminContent(admin.id, resource, id, await readContentJson(request));
    return response({ ok: true, id: result.id }, id ? 200 : 201);
  } catch (error) {
    return failure(error);
  }
}

const localeQuery = z.object({ locale: localeSchema.default("ar") }).strict();
export async function handlePublicContent(request: Request, resource: string): Promise<Response> {
  try {
    const query = params(request);
    switch (resource) {
      case "taxonomy": return response(await getPublicTaxonomy(parse(localeQuery, query).locale));
      case "contact": return response(await getPublicContact(parse(localeQuery, query).locale));
      case "courses": {
        const options = parse(publicCourseQuerySchema, query);
        if (options.slug && (options.page !== 1 || options.q || options.stageId || options.subjectId ||
          options.gradeId || options.age !== undefined || options.ageGroup !== undefined)) throw new AppError("VALIDATION_ERROR");
        const result = await listPublicCourses(options);
        if (options.slug && result.total === 0) throw new AppError("NOT_FOUND");
        return response(result);
      }
      case "teachers": {
        const { locale, ...paging } = parse(pagingSchema.extend({ locale: localeSchema.default("ar") }), query);
        return response(await listPublicTeachers(locale, paging));
      }
      case "reviews": {
        const { locale, ...paging } = parse(pagingSchema.extend({ locale: localeSchema.default("ar") }), query);
        return response(await listPublicReviews(locale, paging));
      }
      case "pages": {
        const { locale, pageKey } = parse(localeQuery.extend({
          pageKey: z.enum(["home", "about", "courses", "teachers", "reviews", "contact"]),
        }), query);
        return response({ items: await listPublicPage(locale, pageKey) });
      }
      default: throw new AppError("NOT_FOUND");
    }
  } catch (error) {
    return failure(error);
  }
}
