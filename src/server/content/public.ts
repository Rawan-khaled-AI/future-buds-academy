import "server-only";
import {ageBandBounds} from "@/lib/public/age-bands";

import { academyWhatsAppPhone } from "@/server/config/academy";
import { getDatabase } from "@/server/database/client";
import { mediaSelect, publicImage } from "@/server/media/projection";
import type { Prisma } from "@/generated/prisma/client";
import { contactSchema, socialSchema, type PublicCourseQuery, type Paging } from "./schemas";

type Locale = "ar" | "en";
const label = (row: { nameAr: string; nameEn: string }, locale: Locale) => locale === "ar" ? row.nameAr : row.nameEn;
const order = [{ sortOrder: "asc" as const }, { id: "asc" as const }];
const bounds = (query: Paging) => ({ skip: (query.page - 1) * query.limit, take: query.limit });

export async function getPublicTaxonomy(locale: Locale) {
  const db = getDatabase();
  const stages = await db.educationStage.findMany({
    where: { active: true }, orderBy: order, take: 100,
    include: { grades: { where: { active: true }, orderBy: order, take: 100 } },
  });
  const subjects = await db.subject.findMany({ where: { active: true }, orderBy: { id: "asc" }, take: 200 });
  return {
    stages: stages.map((stage) => ({
      id: stage.id, code: stage.code, name: label(stage, locale),
      grades: stage.grades.map((grade) => ({ id: grade.id, code: grade.code, name: label(grade, locale) })),
    })),
    subjects: subjects.map((subject) => ({ id: subject.id, code: subject.code, name: label(subject, locale) })),
  };
}

export async function listPublicCourses(query: PublicCourseQuery) {
  const db = getDatabase();
  const and: Prisma.CourseWhereInput[] = [
    { status: "PUBLISHED", translations: { some: { locale: query.locale } } },
    { subjects: { some: {}, none: { subject: { active: false } } } },
    { stages: { some: {}, none: { stage: { active: false } } } },
    { stages: { none: { grades: { some: { grade: { active: false } } } } } },
  ];
  if (query.gradeId) {
    const grade = await db.grade.findFirst({
      where: { id: query.gradeId, active: true, stage: { active: true } },
      select: { stageId: true },
    });
    if (!grade || (query.stageId && query.stageId !== grade.stageId)) return { items: [], total: 0 };
    and.push({ stages: { some: {
      stageId: grade.stageId,
      OR: [{ grades: { none: {} } }, { grades: { some: { gradeId: query.gradeId } } }],
    } } });
  } else if (query.stageId) {
    and.push({ stages: { some: { stageId: query.stageId } } });
  }
  if (query.subjectId) and.push({ subjects: { some: { subjectId: query.subjectId } } });
  if (query.slug) and.push({ translations: { some: { locale: query.locale, slug: query.slug } } });
  if (query.q) and.push({ translations: { some: {
    locale: query.locale, OR: [{ title: { contains: query.q } }, { description: { contains: query.q } }],
  } } });
  if (query.age !== undefined) and.push(
    { OR: [{ ageMin: { not: null } }, { ageMax: { not: null } }] },
    { OR: [{ ageMin: null }, { ageMin: { lte: query.age } }] },
    { OR: [{ ageMax: null }, { ageMax: { gte: query.age } }] },
  );
  if(query.ageGroup){
    const [min,max]=ageBandBounds(query.ageGroup);
    and.push(
      {OR:[{ageMin:{not:null}},{ageMax:{not:null}}]},
      {OR:[{ageMin:null},{ageMin:{lte:max}}]},
      {OR:[{ageMax:null},{ageMax:{gte:min}}]},
    );
  }
  const where: Prisma.CourseWhereInput = { AND: and };
  const records = await db.course.findMany({
    where, ...bounds(query), orderBy: order,
    include: {
      translations: true, image: {select: mediaSelect},
      subjects: { include: { subject: true } },
      stages: { include: { stage: true, grades: { include: { grade: true } } } },
      teachers: { where: { teacher: { status: "PUBLISHED" } }, include: { teacher: {
        include: { translations: { where: { locale: query.locale } } },
      } } },
    },
  });
  const items = records.flatMap((record) => {
    const translation = record.translations.find((item) => item.locale === query.locale);
    if (!translation) return [];
    return [{
      id: record.id, image: publicImage(record.image, query.locale), slug: translation.slug, title: translation.title, description: translation.description,
      duration: translation.durationText, schedule: translation.scheduleText, studyMode: translation.studyModeText,
      alternateSlugs: Object.fromEntries(record.translations.map((item) => [item.locale, item.slug])),
      ...(record.showPrice && record.price !== null && record.currency
        ? { price: { amount: record.price.toFixed(2), currency: record.currency } } : {}),
      ageMin: record.ageMin, ageMax: record.ageMax,
      subjects: record.subjects.map(({ subject }) => ({ id: subject.id, name: label(subject, query.locale) })),
      stages: record.stages.map(({ stage, grades }) => ({
        id: stage.id, name: label(stage, query.locale),
        grades: grades.map(({ grade }) => ({ id: grade.id, name: label(grade, query.locale) })),
      })),
      teachers: record.teachers.flatMap(({ teacher }) => teacher.translations.map((item) => ({
        id: teacher.id, name: item.name, specialization: item.specialization,
      }))),
    }];
  });
  return { items, total: await db.course.count({ where }) };
}

export async function listPublicTeachers(locale: Locale, query: Paging) {
  const db = getDatabase();
  const where: Prisma.TeacherWhereInput = { status: "PUBLISHED", translations: {
    some: { locale, ...(query.q ? { name: { contains: query.q } } : {}) },
  } };
  const records = await db.teacher.findMany({ where, ...bounds(query), orderBy: order,
    include: { translations: { where: { locale } }, image: {select: mediaSelect} } });
  return { items: records.flatMap((row) => row.translations.map((item) => ({
    id: row.id, image: publicImage(row.image, locale), name: item.name, specialization: item.specialization, bio: item.bio,
    qualifications: item.qualifications, experience: item.experienceText,
  }))), total: await db.teacher.count({ where }) };
}

export async function listPublicReviews(locale: Locale, query: Paging) {
  const db = getDatabase();
  const where: Prisma.TestimonialWhereInput = { status: "PUBLISHED", permissionConfirmed: true,
    translations: { some: { locale, ...(query.q ? { text: { contains: query.q } } : {}) } } };
  const records = await db.testimonial.findMany({ where, ...bounds(query), orderBy: order,
    include: { translations: { where: { locale } }, image: {select: mediaSelect} } });
  return { items: records.flatMap((row) => row.translations.map((item) => ({
    id: row.id, firstName: row.approvedFirstName, text: item.text, image: publicImage(row.image, locale),
  }))), total: await db.testimonial.count({ where }) };
}

export async function listPublicPage(locale: Locale, pageKey: string) {
  const records = await getDatabase().pageBlock.findMany({
    where: { enabled: true, pageKey, translations: { some: { locale } } },
    orderBy: order, take: 20, include: { translations: { where: { locale } },
      mediaReferences: {orderBy: {slot: "asc"}, include: {media: {select: mediaSelect}}} },
  });
  return records.flatMap((row) => row.translations.map((item) => ({
    blockKey: row.blockKey, heading: item.heading, text: item.text,
    images: row.mediaReferences.flatMap(ref => {
      const descriptor = publicImage(ref.media, locale);
      return descriptor ? [{slot: ref.slot, ...descriptor}] : [];
    }),
  })));
}

export async function getPublicContact(locale: Locale) {
  const db = getDatabase();
  const setting = await db.siteSetting.findUnique({ where: { key: "academy-contact" } });
  const parsed = contactSchema.safeParse(setting?.value);
  const socials = await db.socialLink.findMany({
    where: { enabled: true }, orderBy: order, take: 20,
  });
  return {
    contact: parsed.success ? {
      name: locale === "ar" ? parsed.data.academyNameAr : parsed.data.academyNameEn,
      phone: parsed.data.officialPhone, whatsapp: academyWhatsAppPhone(),
      email: parsed.data.email, hours: parsed.data.hours[locale],
    } : null,
    socials: socials.flatMap((row) => {
      const result = socialSchema.safeParse({
        platform: row.platform, url: row.url, enabled: row.enabled, sortOrder: row.sortOrder,
      });
      return result.success ? [{ platform: result.data.platform, url: result.data.url }] : [];
    }),
  };
}
