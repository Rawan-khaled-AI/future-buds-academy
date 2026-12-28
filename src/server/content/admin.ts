import "server-only";

import { z } from "zod";
import { isFixedPage, isFixedTaxonomy } from "@/lib/admin/edit-policy";
import { AppError } from "@/lib/app-error";
import { getDatabase } from "@/server/database/client";
import type { Prisma } from "@/generated/prisma/client";
import {
  stageSchema, gradeSchema, subjectSchema, courseSchema, teacherSchema, reviewSchema, pageSchema,
  contactSchema, socialSchema, teacherActionSchema, type Resource, type Paging,
} from "./schemas";

import { MEDIA_DRIVER, MEDIA_MIME } from "@/server/media/config";

async function imageFields(tx: Prisma.TransactionClient, imageId: string | null | undefined) {
  if (imageId === undefined) return {};
  if (imageId !== null) {
    const media = await tx.media.findFirst({where: {
      id: imageId, driver: MEDIA_DRIVER, mimeType: MEDIA_MIME,
      payload: {isNot: null}, altAr: {not: null}, altEn: {not: null},
    }, select: {altAr: true, altEn: true}});
    if (!media?.altAr?.trim() || !media?.altEn?.trim()) throw new AppError("VALIDATION_ERROR");
  }
  return {imageId};
}

const locales = ["ar", "en"] as const;
function parse<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (!result.success) throw new AppError("VALIDATION_ERROR");
  return result.data;
}
const requireValid = (valid: boolean) => { if (!valid) throw new AppError("VALIDATION_ERROR"); };
const requireUnchanged = (valid: boolean) => { if (!valid) throw new AppError("CONFLICT"); };

async function saveCourse(tx: Prisma.TransactionClient, id: string | undefined, input: unknown) {
  const data = parse(courseSchema, input);
  const previous = id ? await tx.course.findUniqueOrThrow({ where: { id }, include: { translations: true, teachers: true } }) : null;
  if (previous) {
    // Stable slugs remain immutable even after archiving.
    requireUnchanged(previous.translations.every((row) => row.slug === data.translations[row.locale].slug));
  }
  const [subjects, stages, grades, teachers] = await Promise.all([
    tx.subject.findMany({ where: { id: { in: data.subjectIds } }, select: { id: true, active: true } }),
    tx.educationStage.findMany({ where: { id: { in: data.stageIds } }, select: { id: true, active: true } }),
    tx.grade.findMany({ where: { id: { in: data.gradeIds } }, select: { id: true, stageId: true, active: true } }),
    tx.teacher.findMany({ where: { id: { in: data.teacherIds } }, select: { id: true, status: true } }),
  ]);
  requireValid(subjects.length === data.subjectIds.length && stages.length === data.stageIds.length &&
    grades.length === data.gradeIds.length && teachers.length === data.teacherIds.length &&
    grades.every((grade) => data.stageIds.includes(grade.stageId)));
  if (data.status === "PUBLISHED") {
    requireValid([...subjects, ...stages, ...grades].every((row) => row.active) &&
      teachers.every((teacher) => teacher.status === "PUBLISHED" ||
        (previous?.status === "PUBLISHED" && previous.teachers.some(link => link.teacherId === teacher.id))));
  }

  const fields = {
    ...await imageFields(tx, data.imageId), status: data.status, sortOrder: data.sortOrder, price: data.price,
    currency: data.currency, showPrice: data.showPrice, ageMin: data.ageMin, ageMax: data.ageMax,
  };
  const saved = id
    ? await tx.course.update({ where: { id }, data: fields })
    : await tx.course.create({ data: fields });

  if (id) {
    await tx.courseGrade.deleteMany({ where: { courseId: id } });
    await tx.courseStage.deleteMany({ where: { courseId: id } });
    await tx.courseSubject.deleteMany({ where: { courseId: id } });
    await tx.courseTeacher.deleteMany({ where: { courseId: id } });
  }
  for (const locale of locales) {
    const translation = data.translations[locale];
    await tx.courseTranslation.upsert({
      where: { courseId_locale: { courseId: saved.id, locale } },
      create: { courseId: saved.id, locale, ...translation },
      update: translation,
    });
  }
  if (data.subjectIds.length) await tx.courseSubject.createMany({
    data: data.subjectIds.map((subjectId) => ({ courseId: saved.id, subjectId })),
  });
  if (data.stageIds.length) await tx.courseStage.createMany({
    data: data.stageIds.map((stageId) => ({ courseId: saved.id, stageId })),
  });
  if (grades.length) await tx.courseGrade.createMany({
    data: grades.map((grade) => ({ courseId: saved.id, stageId: grade.stageId, gradeId: grade.id })),
  });
  if (data.teacherIds.length) await tx.courseTeacher.createMany({
    data: data.teacherIds.map((teacherId) => ({ courseId: saved.id, teacherId })),
  });
  return saved.id;
}

async function saveTeacher(tx: Prisma.TransactionClient, id: string | undefined, input: unknown) {
  const data = parse(teacherSchema, input);
  const fields = { ...await imageFields(tx, data.imageId), status: data.status, sortOrder: data.sortOrder };
  const saved = id ? await tx.teacher.update({ where: { id }, data: fields })
    : await tx.teacher.create({ data: fields });
  for (const locale of locales) {
    const translation = data.translations[locale];
    await tx.teacherTranslation.upsert({
      where: { teacherId_locale: { teacherId: saved.id, locale } },
      create: { teacherId: saved.id, locale, ...translation }, update: translation,
    });
  }
  return saved.id;
}

async function saveReview(tx: Prisma.TransactionClient, id: string | undefined, input: unknown) {
  const data = parse(reviewSchema, input);
  const fields = {
    status: data.status, sortOrder: data.sortOrder,
    ...await imageFields(tx, data.imageId), approvedFirstName: data.approvedFirstName, permissionConfirmed: data.permissionConfirmed,
  };
  const saved = id ? await tx.testimonial.update({ where: { id }, data: fields })
    : await tx.testimonial.create({ data: fields });
  for (const locale of locales) {
    const translation = data.translations[locale];
    await tx.testimonialTranslation.upsert({
      where: { testimonialId_locale: { testimonialId: saved.id, locale } },
      create: { testimonialId: saved.id, locale, ...translation }, update: translation,
    });
  }
  return saved.id;
}

async function savePage(tx: Prisma.TransactionClient, id: string | undefined, input: unknown) {
  const data = parse(pageSchema, input);
  if (isFixedPage(data.pageKey, data.blockKey)) throw new AppError("FORBIDDEN");
  if (id) {
    const existing = await tx.pageBlock.findUniqueOrThrow({ where: { id } });
    requireUnchanged(existing.pageKey === data.pageKey && existing.blockKey === data.blockKey);
  }
  const fields = { pageKey: data.pageKey, blockKey: data.blockKey, enabled: data.enabled, sortOrder: data.sortOrder };
  const saved = id ? await tx.pageBlock.update({ where: { id }, data: fields })
    : await tx.pageBlock.create({ data: fields });
  for (const locale of locales) {
    const translation = data.translations[locale];
    await tx.pageBlockTranslation.upsert({
      where: { blockId_locale: { blockId: saved.id, locale } },
      create: { blockId: saved.id, locale, ...translation }, update: translation,
    });
  }
  return saved.id;
}

async function saveTaxonomy(tx: Prisma.TransactionClient, resource: "stages" | "grades" | "subjects",
  id: string | undefined, input: unknown) {
  if (resource === "stages") {
    const data = parse(stageSchema, input);
    if (id) {
      const old = await tx.educationStage.findUniqueOrThrow({ where: { id } });
      requireUnchanged(old.code === data.code);
      if (!data.active) requireUnchanged((await tx.courseStage.count({
        where: { stageId: id, course: { status: "PUBLISHED" } },
      })) === 0);
    }
    return (id ? await tx.educationStage.update({ where: { id }, data })
      : await tx.educationStage.create({ data })).id;
  }
  if (resource === "grades") {
    const data = parse(gradeSchema, input);
    const stage = await tx.educationStage.findUnique({ where: { id: data.stageId } });
    requireValid(Boolean(stage && (stage.active || !data.active)));
    if (id) {
      const old = await tx.grade.findUniqueOrThrow({ where: { id } });
      requireUnchanged(old.stageId === data.stageId && old.code === data.code);
      if (!data.active) requireUnchanged((await tx.courseGrade.count({
        where: { gradeId: id, courseStage: { course: { status: "PUBLISHED" } } },
      })) === 0);
    }
    return (id ? await tx.grade.update({ where: { id }, data }) : await tx.grade.create({ data })).id;
  }
  const data = parse(subjectSchema, input);
  if (id) {
    const old = await tx.subject.findUniqueOrThrow({ where: { id } });
    requireUnchanged(old.code === data.code);
    if (!data.active) requireUnchanged((await tx.courseSubject.count({
      where: { subjectId: id, course: { status: "PUBLISHED" } },
    })) === 0);
  }
  return (id ? await tx.subject.update({ where: { id }, data }) : await tx.subject.create({ data })).id;
}

/** Caller must be server-authorized; actorId comes from requireAdmin, never body. */
export async function saveAdminContent(actorId: string, resource: Resource, id: string | undefined, input: unknown) {
  if (isFixedTaxonomy(resource)) throw new AppError("FORBIDDEN");
  return getDatabase().$transaction(async (tx) => {
    let savedId: string;
    switch (resource) {
      case "courses": savedId = await saveCourse(tx, id, input); break;
      case "teachers": savedId = await saveTeacher(tx, id, input); break;
      case "reviews": savedId = await saveReview(tx, id, input); break;
      case "pages": savedId = await savePage(tx, id, input); break;
      case "settings": {
        const value = parse(contactSchema, input);
        // Legacy JSON is retained for schema compatibility, but never controls the official number.
        requireValid(value.whatsappPhone === null);
        const key = "academy-contact";
        if (id) {
          requireValid(id === key);
          const prior = await tx.siteSetting.findUniqueOrThrow({ where: { key } });
          const names = z.object({academyNameAr: z.string(), academyNameEn: z.string()}).parse(prior.value);
          if (names.academyNameAr !== value.academyNameAr || names.academyNameEn !== value.academyNameEn) throw new AppError("FORBIDDEN");
          await tx.siteSetting.update({ where: { key }, data: { value } });
        } else {
          await tx.siteSetting.create({ data: { key, value } });
        }
        savedId = key;
        break;
      }
      case "socials": {
        const data = parse(socialSchema, input);
        if (id) {
          const old = await tx.socialLink.findUniqueOrThrow({ where: { id } });
          requireUnchanged(old.platform === data.platform);
        }
        savedId = (id ? await tx.socialLink.update({ where: { id }, data })
          : await tx.socialLink.create({ data })).id;
        break;
      }
      default: savedId = await saveTaxonomy(tx, resource, id, input);
    }
    await tx.auditEvent.create({ data: {
      actorId, action: id ? "CONTENT_UPDATE" : "CONTENT_CREATE", entityType: resource, entityId: savedId,
    } });
    return { id: savedId };
  }, { isolationLevel: "Serializable", timeout: 10_000, maxWait: 5_000 });
}

/** Teacher-only lifecycle; keep existing course links on hide and keep shared media on delete. */
export async function changeTeacherPublication(actorId: string, id: string, input: unknown) {
  const { action } = parse(teacherActionSchema, input);
  return getDatabase().$transaction(async tx => {
    const teacher = await tx.teacher.findUnique({ where: { id }, include: { translations: true } });
    if (!teacher) throw new AppError("NOT_FOUND");
    if (action === "delete") {
      // The existing foreign keys cascade teacher translations and course links only.
      await tx.teacher.delete({ where: { id } });
    } else {
      if (action === "publish") {
        requireValid(["ar", "en"].every(locale =>
          teacher.translations.some(item => item.locale === locale && Boolean(item.name.trim()))));
        await imageFields(tx, teacher.imageId);
      }
      await tx.teacher.update({ where: { id }, data: { status: action === "hide" ? "ARCHIVED" : "PUBLISHED" } });
    }
    await tx.auditEvent.create({ data: {
      actorId, action: action === "delete" ? "CONTENT_DELETE" : action === "hide" ? "CONTENT_HIDE" : "CONTENT_PUBLISH",
      entityType: "teachers", entityId: id,
    } });
    return { id };
  }, { isolationLevel: "Serializable", timeout: 10_000, maxWait: 5_000 });
}

export async function listAdminContent(resource: Resource, query: Paging, id?: string) {
  const db = getDatabase();
  const bounds = { skip: (query.page - 1) * query.limit, take: query.limit };
  const term = query.q;
  const selectId = id ? { id } : {};
  const names = term ? { OR: [{ nameAr: { contains: term } }, { nameEn: { contains: term } }] } : {};
  const common = { ...bounds, orderBy: { id: "asc" as const } };
  switch (resource) {
    case "stages": {
      const where = { ...selectId, ...names };
      return { items: await db.educationStage.findMany({ where, ...common }), total: await db.educationStage.count({ where }) };
    }
    case "grades": {
      const where = { ...selectId, ...names };
      return { items: await db.grade.findMany({ where, ...common }), total: await db.grade.count({ where }) };
    }
    case "subjects": {
      const where = { ...selectId, ...names };
      return { items: await db.subject.findMany({ where, ...common }), total: await db.subject.count({ where }) };
    }
    case "courses": {
      const where = { ...selectId, ...(term ? { translations: { some: { title: { contains: term } } } } : {}) };
      return { items: await db.course.findMany({
        where, ...common, include: { translations: true, subjects: true, stages: { include: { grades: true } }, teachers: true },
      }), total: await db.course.count({ where }) };
    }
    case "teachers": {
      const where = { ...selectId, ...(term ? { translations: { some: { name: { contains: term } } } } : {}) };
      return { items: await db.teacher.findMany({ where, ...common, include: { translations: true } }), total: await db.teacher.count({ where }) };
    }
    case "reviews": {
      const where = { ...selectId, ...(term ? { translations: { some: { text: { contains: term } } } } : {}) };
      return { items: await db.testimonial.findMany({ where, ...common, include: { translations: true } }), total: await db.testimonial.count({ where }) };
    }
    case "settings": {
      if (id && id !== "academy-contact") return { items: [], total: 0 };
      const row = await db.siteSetting.findUnique({ where: { key: "academy-contact" } });
      return { items: row ? [{ id: row.key, value: row.value }] : [], total: row ? 1 : 0 };
    }
    case "socials": {
      const where = { ...selectId, ...(term ? { platform: { contains: term } } : {}) };
      return { items: await db.socialLink.findMany({ where, ...common }), total: await db.socialLink.count({ where }) };
    }
    case "pages": {
      const where = { ...selectId, ...(term ? { OR: [{ pageKey: { contains: term } }, { blockKey: { contains: term } }] } : {}) };
      return { items: await db.pageBlock.findMany({ where, ...common, include: { translations: true } }), total: await db.pageBlock.count({ where }) };
    }
  }
}
