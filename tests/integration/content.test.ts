import { randomBytes, randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { hashPassword } from "better-auth/crypto";
import { getDatabase } from "@/server/database/client";
import { getDatabaseConfiguration } from "@/server/database/config";
import { adminAuthPost } from "@/server/auth/http";
import { loginBucketKey } from "@/server/auth/rate-limit";
import { stageSchema, gradeSchema } from "@/server/content/schemas";
import { handleAdminContent, handlePublicContent } from "@/server/content/http";

const config = getDatabaseConfiguration();
if (process.env.FUTURE_BUDS_DB_TEST_TARGET !== "mariadb" || config.host !== "127.0.0.1" ||
    config.port !== 3307 || config.database !== "future_buds_dev" ||
    config.user !== "future_buds_app" || config.ssl) throw new Error("Refusing non-local content tests");

const origin = "https://academy.example";
const secret = randomBytes(32).toString("hex");
const marker = randomUUID().slice(0, 12);
const actorId = randomUUID();
const db = getDatabase();
const created = { stages: [] as string[], grades: [] as string[], subjects: [] as string[],
  courses: [] as string[], teachers: [] as string[], reviews: [] as string[] };
type Collection = keyof typeof created;
let sessionCookie = "";
let actorCreated = false;
const email = actorId + "@example.invalid";
const password = randomBytes(24).toString("hex");

function request(resource: string, method = "GET", data?: unknown, id?: string, cookie = sessionCookie, from = origin) {
  return new Request(origin + "/api/admin/content/" + resource + (id ? "?id=" + id : ""), {
    method, headers: { origin: from, cookie, "content-type": "application/json" },
    ...(data === undefined ? {} : { body: JSON.stringify(data) }),
  });
}
async function create(resource: Collection, data: unknown) {
  if (resource === "stages" || resource === "grades") {
    expect((await handleAdminContent(request(resource, "POST", data), resource)).status).toBe(403);
    const row = resource === "stages" ? await db.educationStage.create({data:stageSchema.parse(data)}) : await db.grade.create({data:gradeSchema.parse(data)});
    created[resource].push(row.id);
    return row.id;
  }
  const response = await handleAdminContent(request(resource, "POST", data), resource);
  expect(response.status).toBe(201);
  const result = await response.json() as { id: string };
  created[resource].push(result.id);
  return result.id;
}
function publicGet(resource: string, params: Record<string, string> = {}) {
  return handlePublicContent(new Request(origin + "/api/public/content/" + resource + "?" + new URLSearchParams(params)), resource);
}
beforeAll(async () => {
  vi.stubEnv("APP_BASE_URL", origin);
  vi.stubEnv("BETTER_AUTH_SECRET", randomBytes(32).toString("hex"));
  vi.stubEnv("AUTH_RATE_LIMIT_SECRET", secret);
  await db.user.create({ data: {
    id: actorId, email, name: "Synthetic content admin", isActive: true,
    accounts: { create: { id: randomUUID(), providerId: "credential", accountId: actorId, password: await hashPassword(password) } },
  } });
  actorCreated = true;
  const login = await adminAuthPost(new Request(origin + "/api/auth/sign-in/email", {
    method: "POST", headers: { origin, "content-type": "application/json" },
    body: JSON.stringify({ email, password }),
  }));
  expect(login.status).toBe(200);
  sessionCookie = login.headers.getSetCookie().map((value) => value.split(";")[0]).join("; ");
});
afterAll(async () => {
  try {
    await db.course.deleteMany({ where: { id: { in: created.courses } } });
    await db.teacher.deleteMany({ where: { id: { in: created.teachers } } });
    await db.testimonial.deleteMany({ where: { id: { in: created.reviews } } });
    await db.grade.deleteMany({ where: { id: { in: created.grades } } });
    await db.educationStage.deleteMany({ where: { id: { in: created.stages } } });
    await db.subject.deleteMany({ where: { id: { in: created.subjects } } });
    await db.auditEvent.deleteMany({ where: { actorId } });
    if (actorCreated) await db.user.delete({ where: { id: actorId } });
    await db.rateLimitBucket.deleteMany({ where: { scope: "LOGIN", keyHash: loginBucketKey(secret) } });
  } finally {
    await db.$disconnect();
    vi.unstubAllEnvs();
  }
});

describe("fully guarded content services on local MariaDB", () => {
  it("rejects anonymous access and cross-origin mutations", async () => {
    expect((await handleAdminContent(request("courses", "GET", undefined, undefined, ""), "courses")).status).toBe(401);
    expect((await handleAdminContent(request("courses", "POST", {}, undefined, sessionCookie, "https://attacker.example"), "courses")).status).toBe(403);
  });

  it("validates classifications, publishes translated courses, hides prices and preserves slugs", async () => {
    const base = { code: "stage-" + marker, nameAr: "مرحلة " + marker, nameEn: "Stage " + marker };
    const stageId = await create("stages", base);
    const otherStageId = await create("stages", { ...base, code: "other-" + marker });
    const gradeId = await create("grades", { ...base, code: "grade-" + marker, stageId });
    const otherGradeId = await create("grades", { ...base, code: "other-grade-" + marker, stageId: otherStageId });
    const subjectId = await create("subjects", { ...base, code: "subject-" + marker });
    const teacherId = await create("teachers", {
      status: "PUBLISHED", translations: { ar: { name: "معلم تجريبي " + marker }, en: { name: "Synthetic teacher " + marker } },
    });
    const slug = "test-" + marker;
    const course = {
      status: "DRAFT", translations: {
        ar: { slug: "دورة-" + marker, title: "دورة " + marker },
        en: { slug, title: "Course " + marker },
      },
      stageIds: [stageId], gradeIds: [gradeId], subjectIds: [subjectId], teacherIds: [teacherId],
      ageMin: 4, ageMax: 8, price: "25.50", currency: "AED", showPrice: false,
    };
    expect((await handleAdminContent(request("courses", "POST", { ...course, gradeIds: [otherGradeId] }), "courses")).status).toBe(400);
    const id = await create("courses", course);
    expect((await publicGet("courses", { locale: "en", slug })).status).toBe(404);
    const published = { ...course, status: "PUBLISHED" };
    expect((await handleAdminContent(request("courses", "PUT", published, id), "courses")).status).toBe(200);
    const matches = await publicGet("courses", { locale: "en", stageId, gradeId, subjectId, age: "6", q: marker });
    expect(matches.status).toBe(200);
    const result = await matches.json();
    expect(result.items).toHaveLength(1);
    expect(result.items[0].title).toBe("Course " + marker);
    expect(result.items[0]).not.toHaveProperty("price");
    expect(result.items[0].alternateSlugs.ar).toBe("دورة-" + marker);
    expect((await (await publicGet("courses", { locale: "en", subjectId, age: "10" })).json()).total).toBe(0);
    expect((await (await publicGet("courses", { locale: "en", subjectId, ageGroup: "6-12" })).json()).total).toBe(1);
    expect((await (await publicGet("courses", { locale: "en", subjectId, ageGroup: "12-15" })).json()).total).toBe(0);
    expect((await publicGet("courses", { locale: "en", age: "6", ageGroup: "6-12" })).status).toBe(400);
    expect((await publicGet("courses", { locale: "en", slug, ageGroup: "6-12" })).status).toBe(400);

    expect((await handleAdminContent(request("courses", "PUT", { ...published, showPrice: true }, id), "courses")).status).toBe(200);
    const shown = await (await publicGet("courses", { locale: "en", slug })).json();
    expect(shown.items[0].price).toEqual({ amount: "25.50", currency: "AED" });
    expect((await handleAdminContent(request("courses", "PUT", {
      ...published, translations: { ...published.translations, en: { slug: "changed-" + marker, title: "Changed" } },
    }, id), "courses")).status).toBe(409);
    expect((await handleAdminContent(request("stages", "PUT", { ...base, active: false }, stageId), "stages")).status).toBe(403);

    const teacherAction = (action: string, confirmed = true) =>
      handleAdminContent(request("teachers", "PATCH", {action, confirmed}, teacherId), "teachers");
    expect((await teacherAction("delete", false)).status).toBe(400);
    expect((await teacherAction("hide")).status).toBe(200);
    expect((await db.teacher.findUniqueOrThrow({where:{id:teacherId}})).status).toBe("ARCHIVED");
    expect(await db.courseTeacher.count({where:{courseId:id,teacherId}})).toBe(1);
    for (const locale of ["ar","en"]) {
      expect((await (await publicGet("teachers", {locale,q:marker})).json()).total).toBe(0);
    }
    expect((await (await publicGet("courses", {locale:"en",slug})).json()).items[0].teachers).toEqual([]);
    expect((await handleAdminContent(request("courses", "PUT", published, id), "courses")).status).toBe(200);
    expect((await teacherAction("publish")).status).toBe(200);
    expect((await (await publicGet("teachers", {locale:"en",q:marker})).json()).total).toBe(1);
    expect((await (await publicGet("courses", {locale:"en",slug})).json()).items[0].teachers[0].id).toBe(teacherId);
    expect((await teacherAction("delete")).status).toBe(200);
    expect(await db.teacher.findUnique({where:{id:teacherId}})).toBeNull();
    expect(await db.teacherTranslation.count({where:{teacherId}})).toBe(0);
    expect(await db.courseTeacher.count({where:{teacherId}})).toBe(0);
    expect((await publicGet("courses", {locale:"en",slug})).status).toBe(200);
    expect(await db.auditEvent.count({where:{actorId,entityId:teacherId,action:"CONTENT_DELETE"}})).toBe(1);
    expect((await handleAdminContent(request("courses", "PUT", { ...published, teacherIds: [], status: "ARCHIVED" }, id), "courses")).status).toBe(200);
    expect((await publicGet("courses", { locale: "en", slug })).status).toBe(404);
    expect(await db.auditEvent.count({ where: { actorId, entityId: id } })).toBe(5);
  });

  it("requires explicit permission before publishing reviews", async () => {
    const data = { status: "PUBLISHED", approvedFirstName: "Test",
      translations: { ar: { text: "رأي " + marker }, en: { text: "Review " + marker } } };
    expect((await handleAdminContent(request("reviews", "POST", data), "reviews")).status).toBe(400);
    await create("reviews", { ...data, permissionConfirmed: true });
    const result = await (await publicGet("reviews", { locale: "en", q: marker })).json();
    expect(result.items).toHaveLength(1);
    expect(result.items[0].firstName).toBe("Test");
    expect(result.items[0]).not.toHaveProperty("permissionConfirmed");
  });
});
