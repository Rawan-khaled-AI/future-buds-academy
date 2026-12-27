import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "../../src/generated/prisma/client";

const target = process.env.FUTURE_BUDS_DB_TEST_TARGET;
const expected = target === "mariadb"
  ? { port: "3307", database: "future_buds_dev", user: "future_buds_app" }
  : undefined;
const url = new URL(process.env.DATABASE_URL ?? "mysql://invalid:invalid@127.0.0.1/invalid");

if (!expected || url.protocol !== "mysql:" || url.hostname !== "127.0.0.1" ||
    url.port !== expected.port || url.pathname !== "/" + expected.database ||
    decodeURIComponent(url.username) !== expected.user) {
  throw new Error("Refusing to run integration tests against a non-local database.");
}

const prisma = new PrismaClient({
  adapter: new PrismaMariaDb({
    host: url.hostname,
    port: Number(url.port),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: expected.database,
    connectionLimit: 2,
    timezone: "Z",
  }),
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("local database integrity", () => {
  it("connects to the requested engine", async () => {
    const result = await prisma.$queryRaw<{ version: string }[]>`SELECT VERSION() AS version`;
    expect(result[0]?.version).toBeTruthy();
    expect(result[0]?.version.toLowerCase()).toContain("mariadb");
  });

  it("persists and enforces schema invariants with synthetic data, then rolls back", async () => {
    const key = randomUUID();
    const marker = new Error("intentional synthetic transaction rollback");
    await expect(prisma.$transaction(async (tx) => {
      const stage = await tx.educationStage.create({
        data: { code: `test-${key}`, nameAr: "مرحلة اختبار", nameEn: "Synthetic stage" },
      });
      const other = await tx.educationStage.create({
        data: { code: `other-${key}`, nameAr: "مرحلة أخرى", nameEn: "Other stage" },
      });
      const grade = await tx.grade.create({
        data: { stageId: stage.id, code: "one", nameAr: "صف تجريبي", nameEn: "Synthetic grade" },
      });
      const wrongGrade = await tx.grade.create({
        data: { stageId: other.id, code: "one", nameAr: "صف آخر", nameEn: "Other grade" },
      });
      const course = await tx.course.create({
        data: { status: "PUBLISHED", translations: { create: [
          { locale: "ar", slug: `test-ar-${key}`, title: "دورة تجريبية", description: "وصف تجريبي" },
          { locale: "en", slug: `test-en-${key}`, title: "Synthetic course", description: "Synthetic description" },
        ] } },
      });
      await tx.courseStage.create({ data: { courseId: course.id, stageId: stage.id } });
      await tx.courseGrade.create({ data: { courseId: course.id, stageId: stage.id, gradeId: grade.id } });
      await expect(tx.courseGrade.create({
        data: { courseId: course.id, stageId: stage.id, gradeId: wrongGrade.id },
      })).rejects.toThrow();
      await expect(tx.course.update({ where: { id: course.id }, data: { showPrice: true } })).rejects.toThrow();
      await expect(tx.course.update({ where: { id: course.id }, data: { price: -1 } })).rejects.toThrow();
      await expect(tx.course.update({ where: { id: course.id }, data: { ageMin: 12, ageMax: 6 } })).rejects.toThrow();
      await expect(tx.testimonial.create({ data: { status: "PUBLISHED" } })).rejects.toThrow();

      const version = `test-${key}`;
      await tx.privacyPolicyVersion.create({
        data: { version, locale: "ar", policyText: "نص اختبار غير منشور للجمهور",
          guardianConsentText: "موافقة اختبار", publishedAt: new Date() },
      });
      const base = {
        requestToken: key,
        studentName: "طالب اختباري",
        ageYears: 8,
        stageId: stage.id,
        gradeId: grade.id,
        whatsappPhone: "+12025550100",
        courseId: course.id,
        stageLabelSnapshot: "مرحلة اختبار",
        gradeLabelSnapshot: "صف تجريبي",
        courseLabelSnapshot: "دورة تجريبية",
        locale: "ar" as const,
        consentVersion: version,
        consentActor: "GUARDIAN" as const,
        consentAt: new Date(),
      };
      const registration = await tx.registration.create({ data: base });
      expect(registration.notes).toBeNull();
      const withNotes = await tx.registration.create({
        data: { ...base, requestToken: randomUUID(), notes: "ملاحظة اختبار" },
      });
      expect(withNotes.notes).toBe("ملاحظة اختبار");
      expect(registration.status).toBe("NEW");
      await expect(tx.registration.create({ data: base })).rejects.toThrow();
      await expect(tx.registration.create({
        data: { ...base, requestToken: randomUUID(), gradeId: wrongGrade.id },
      })).rejects.toThrow();
      await expect(tx.registration.create({
        data: { ...base, requestToken: randomUUID(), ageYears: null, ageGroup: null },
      })).rejects.toThrow();
      await expect(tx.registration.create({
        data: { ...base, requestToken: randomUUID(), ageGroup: "6-12" },
      })).rejects.toThrow();
      await expect(tx.registration.create({
        data: { ...base, requestToken: randomUUID(), consentVersion: "missing-version" },
      })).rejects.toThrow();
      await expect(tx.course.delete({ where: { id: course.id } })).rejects.toThrow();
      await expect(tx.privacyPolicyVersion.delete({
        where: { version_locale: { version, locale: "ar" } },
      })).rejects.toThrow();

      const inquiry = await tx.inquiry.create({
        data: { requestToken: randomUUID(), name: "اختبار", topic: "اختبار",
          message: "رسالة اختبار", locale: "ar" },
      });
      expect(inquiry.whatsappPhone).toBeNull();
      expect(inquiry.phone).toBeNull();

      const admin = await tx.user.create({
        data: { id: key, name: "Synthetic admin", email: `test-${key}@example.invalid` },
      });
      expect(admin.isActive).toBe(false);
      const token = "TEST-" + key;
      await tx.session.create({ data: { id: randomUUID(), userId: admin.id, token, expiresAt: new Date(Date.now() + 60_000) } });
      expect(await tx.session.findUnique({ where: { token: token.toLowerCase() } })).toBeNull();
      await tx.auditEvent.create({ data: { actorId: admin.id, action: "TEST", entityType: "TEST" } });
      await expect(tx.user.delete({ where: { id: admin.id } })).rejects.toThrow();

      throw marker;
    }, { timeout: 25_000 })).rejects.toThrow(marker.message);
  });
});
