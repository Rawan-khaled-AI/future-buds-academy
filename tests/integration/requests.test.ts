import { randomBytes, randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { hashPassword } from "better-auth/crypto";
import { getDatabase } from "@/server/database/client";
import { getDatabaseConfiguration } from "@/server/database/config";
import { adminAuthPost } from "@/server/auth/http";
import { loginBucketKey } from "@/server/auth/rate-limit";
import { requestBucketKey } from "@/server/requests/limits";
import { publishPolicy } from "@/server/requests/admin";
import { handleAdminRequest, handlePublicRequest } from "@/server/requests/http";

const config = getDatabaseConfiguration();
if (process.env.FUTURE_BUDS_DB_TEST_TARGET !== "mariadb" || config.host !== "127.0.0.1" ||
  config.port !== 3307 || config.database !== "future_buds_dev" || config.user !== "future_buds_app" || config.ssl)
  throw new Error("Refusing non-local request tests");
const db = getDatabase();
const origin = "https://academy.example";
const secret = randomBytes(32).toString("hex");
const actor = randomUUID();
const version = "test-" + actor;
const email = actor + "@example.invalid";
const password = randomBytes(24).toString("hex");
const phone = "+19995550111";
const phoneOnly = "+19995550112";
const tokens: string[] = [];
let stageId = "", gradeId = "", subjectId = "", courseId = "", cookie = "";
let actorCreated = false;
let policyCreated = false;
const nextToken = () => {const token = randomUUID(); tokens.push(token); return token;};
function req(resource: string, body?: unknown, credentials = "", from = origin) {
  return new Request(origin + "/api/requests/" + resource, {
    method: body === undefined ? "GET" : "POST",
    headers: {origin: from, cookie: credentials, "content-type": "application/json"},
    ...(body === undefined ? {} : {body: JSON.stringify(body)}),
  });
}
function pub(resource: string, body?: unknown) {return handlePublicRequest(req(resource, body), resource);}
function admin(resource: string, body?: unknown) {return handleAdminRequest(req(resource, body, cookie), resource);}
beforeAll(async () => {
  vi.stubEnv("APP_BASE_URL", origin);
  vi.stubEnv("BETTER_AUTH_SECRET", randomBytes(32).toString("hex"));
  vi.stubEnv("AUTH_RATE_LIMIT_SECRET", secret);
  await db.user.create({data: {id: actor, email, name: "Synthetic requests admin", isActive: true,
    accounts: {create: {id: randomUUID(), providerId: "credential", accountId: actor, password: await hashPassword(password)}}}});
  actorCreated = true;
  const login = await adminAuthPost(new Request(origin + "/api/auth/sign-in/email", {method: "POST",
    headers: {origin, "content-type": "application/json"}, body: JSON.stringify({email, password})}));
  expect(login.status).toBe(200);
  cookie = login.headers.getSetCookie().map(v => v.split(";")[0]).join("; ");
  const p = {policyText: "Synthetic policy", guardianConsentText: "Synthetic consent", adultConsentText: "Synthetic adult consent"};
  expect((await admin("privacy", {version, approved: true, translations: {ar: p, en: p}})).status).toBe(403);
  expect((await admin("templates",{purpose:"PUBLIC_CONTACT",locale:"en",content:"Attempted mutation"})).status).toBe(403);
  await publishPolicy(actor,{version,approved:true,translations:{ar:p,en:p}});
  policyCreated = true;
  const stage = await db.educationStage.create({data: {code: actor, nameAr: "مرحلة اختبار", nameEn: "Test stage"}});
  stageId = stage.id;
  const grade = await db.grade.create({data: {stageId, code: actor, nameAr: "صف اختبار", nameEn: "Test grade"}});
  gradeId = grade.id;
  const subject = await db.subject.create({data: {code: actor, nameAr: "مادة اختبار", nameEn: "Test subject"}});
  subjectId = subject.id;
  const course = await db.course.create({data: {status: "PUBLISHED",
    translations: {create: [{locale: "ar", slug: actor, title: "كورس اختبار"}, {locale: "en", slug: actor, title: "Test course"}]},
    subjects: {create: {subjectId}}, stages: {create: {stageId, grades: {create: {gradeId}}}},
  }});
  courseId = course.id;
});
afterAll(async () => {
  try {
    await db.registration.deleteMany({where: {requestToken: {in: tokens}}});
    await db.inquiry.deleteMany({where: {requestToken: {in: tokens}}});
    if (courseId) await db.course.delete({where: {id: courseId}});
    if (gradeId) await db.grade.delete({where: {id: gradeId}});
    if (stageId) await db.educationStage.delete({where: {id: stageId}});
    if (subjectId) await db.subject.delete({where: {id: subjectId}});
    if (policyCreated) await db.privacyPolicyVersion.deleteMany({where: {version}});
    await db.auditEvent.deleteMany({where: {actorId: actor}});
    if (actorCreated) await db.user.delete({where: {id: actor}});
    await db.rateLimitBucket.deleteMany({where: {keyHash: {in: [
      loginBucketKey(secret), requestBucketKey(secret, "REGISTRATION", "global"),
      requestBucketKey(secret, "REGISTRATION", "phone:" + phone),
      requestBucketKey(secret, "INQUIRY", "global"),
      requestBucketKey(secret, "INQUIRY", "phone:" + phone),
      requestBucketKey(secret, "INQUIRY", "phone:" + phoneOnly),
    ]}}});
  } finally {
    await db.$disconnect();
    vi.unstubAllEnvs();
  }
});
function registration() {
  return {requestToken: nextToken(), locale: "en", studentName: "Synthetic student", ageYears: 10, stageId, gradeId,
    courseId, guardianPhone: phone, whatsappPhone: phone, consentVersion: version, consentActor: "GUARDIAN", consentAccepted: true};
}
describe("private request lifecycle against local MariaDB", () => {
  it("requires approved consent and valid grade, then deduplicates persisted registration", async () => {
    expect((await pub("registrations", {...registration(), gradeId: null})).status).toBe(400);
    expect((await pub("registrations", {...registration(), consentVersion: "stale"})).status).toBe(409);
    expect((await pub("registrations", {...registration(), guardianPhone: null})).status).toBe(400);
    const input = registration();
    const accepted = await pub("registrations", input);
    expect(accepted.status).toBe(200);
    expect(await accepted.json()).toEqual({ok: true});
    expect((await pub("registrations", input)).status).toBe(200);
    const rows = await db.registration.findMany({where: {requestToken: input.requestToken}});
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({status: "NEW", gradeLabelSnapshot: "Test grade", courseLabelSnapshot: "Test course",
      subjectLabelSnapshot: "Test subject", consentVersion: version, guardianPhone: phone});
    expect(rows[0].consentAt).toBeInstanceOf(Date);
    expect((await handleAdminRequest(req("registrations"), "registrations")).status).toBe(401);
    expect((await pub("registrations")).status).toBe(404);
    expect((await handleAdminRequest(req("registrations", {action: "status", id: rows[0].id, status: "CONTACTED"},
      cookie, "https://evil.example"), "registrations")).status).toBe(403);
    expect((await admin("registrations", {action: "status", id: rows[0].id, status: "CONTACTED"})).status).toBe(200);
    const search = await admin("registrations", {action: "search", q: "Synthetic student", status: "CONTACTED", stageId});
    expect(search.status).toBe(200);
    const result = await search.json();
    expect(result.total).toBe(1);
    expect(result.items[0]).not.toHaveProperty("requestToken");
    expect(await db.auditEvent.count({where: {actorId: actor, entityId: rows[0].id, action: "REQUEST_STATUS"}})).toBe(1);
  });
  it("requires inquiry phone, permits no WhatsApp, deduplicates and supports explicit deletion", async () => {
    const input = {requestToken: nextToken(), locale: "en", name: "Synthetic inquiry", topic: actor, message: "Example", phone: phoneOnly};
    expect((await pub("inquiries", {...input, phone: null})).status).toBe(400);
    expect((await pub("inquiries", input)).status).toBe(200);
    expect((await pub("inquiries", input)).status).toBe(200);
    const row = await db.inquiry.findUniqueOrThrow({where: {requestToken: input.requestToken}});
    expect(row.phone).toBe(phoneOnly);
    expect(row.whatsappPhone).toBeNull();
    const link = await admin("inquiries", {action: "whatsapp", id: row.id});
    expect(await link.json()).toEqual({url: null});
    expect((await admin("inquiries", {action: "delete", id: row.id, confirmed: false})).status).toBe(400);
    expect((await admin("inquiries", {action: "delete", id: row.id, confirmed: true})).status).toBe(200);
    expect(await db.inquiry.count({where: {id: row.id}})).toBe(0);
  });
  it("enforces database-backed per-contact rate limits", async () => {
    for (let i = 0; i < 5; i++) {
      expect((await pub("inquiries", {requestToken: nextToken(), locale: "en", name: "Synthetic",
        topic: actor, message: "Example", phone, whatsappPhone: phone})).status).toBe(200);
    }
    expect((await pub("inquiries", {requestToken: nextToken(), locale: "en", name: "Synthetic",
      topic: actor, message: "Example", phone, whatsappPhone: phone})).status).toBe(429);
  });
});
