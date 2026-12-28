import { z } from "zod";
import {catalogueAgeBands} from "@/lib/public/age-bands";

export const resources = ["stages", "grades", "subjects", "courses", "teachers", "reviews", "pages", "settings", "socials"] as const;
export type Resource = typeof resources[number];
export const resourceSchema = z.enum(resources);
export const localeSchema = z.enum(["ar", "en"]);
export const idSchema = z.string().min(1).max(30).regex(/^[a-zA-Z0-9_-]+$/);
const code = z.string().min(1).max(64).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const text = (max: number) => z.string().trim().min(1).max(max);
const optionalText = (max: number) => z.string().trim().max(max).nullable().optional()
  .transform((value) => value || null);
const order = z.number().int().min(0).max(10_000).default(0);
const status = z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).default("DRAFT");
const age = z.number().int().min(4).max(120);
const ids = z.array(idSchema).max(50).refine((items) => new Set(items).size === items.length);
const bilingual = <T extends z.ZodType>(schema: T) => z.object({ ar: schema, en: schema }).strict();

const taxonomy = {
  code, nameAr: text(120), nameEn: text(120), active: z.boolean().default(true),
};

export const stageSchema = z.object({ ...taxonomy, sortOrder: order }).strict();
export const gradeSchema = z.object({ ...taxonomy, stageId: idSchema, sortOrder: order }).strict();
export const subjectSchema = z.object(taxonomy).strict();

const courseTranslation = z.object({
  slug: z.string().trim().min(1).max(160).regex(/^[\p{L}\p{N}\p{M}]+(?:-[\p{L}\p{N}\p{M}]+)*$/u),
  title: text(200),
  description: optionalText(5000),
  durationText: optionalText(250),
  scheduleText: optionalText(250),
  studyModeText: optionalText(250),
}).strict();

export const courseSchema = z.object({
  imageId: idSchema.nullable().optional(),
  status, sortOrder: order, translations: bilingual(courseTranslation),
  price: z.string().regex(/^(0|[1-9]\d{0,9})(\.\d{1,2})?$/).nullable().default(null),
  currency: z.string().regex(/^[A-Z]{3}$/).nullable().default(null),
  showPrice: z.boolean().default(false),
  ageMin: age.nullable().default(null),
  ageMax: age.nullable().default(null),
  subjectIds: ids.default([]),
  stageIds: ids.default([]),
  gradeIds: ids.default([]),
  teacherIds: ids.default([]),
}).strict().superRefine((value, ctx) => {
  if ((value.price === null) !== (value.currency === null) || (value.showPrice && value.price === null))
    ctx.addIssue({ code: "custom", path: ["price"], message: "Invalid price configuration" });
  if (value.ageMin !== null && value.ageMax !== null && value.ageMin > value.ageMax)
    ctx.addIssue({ code: "custom", path: ["ageMax"], message: "Invalid age range" });
  if (value.gradeIds.length && !value.stageIds.length)
    ctx.addIssue({ code: "custom", path: ["gradeIds"], message: "Grades require stages" });
  if (value.status === "PUBLISHED" && (!value.subjectIds.length || !value.stageIds.length))
    ctx.addIssue({ code: "custom", path: ["subjectIds"], message: "Published courses require classification" });
});

const teacherTranslation = z.object({
  name: text(180), specialization: optionalText(250), bio: optionalText(5000),
  qualifications: optionalText(4000), experienceText: optionalText(250),
}).strict();
export const teacherSchema = z.object({
  imageId: idSchema.nullable().optional(),
  status, sortOrder: order, translations: bilingual(teacherTranslation),
}).strict();

export const teacherActionSchema = z.object({
  action: z.enum(["hide", "publish", "delete"]),
  confirmed: z.literal(true),
}).strict();

export const reviewSchema = z.object({
  imageId: idSchema.nullable().optional(),
  status, sortOrder: order,
  approvedFirstName: z.string().trim().max(100).refine((value) => !/\s/.test(value))
    .nullable().optional().transform((value) => value || null),
  permissionConfirmed: z.boolean().default(false),
  translations: bilingual(z.object({ text: text(5000) }).strict()),
}).strict().refine((value) => value.status !== "PUBLISHED" || value.permissionConfirmed,
  { path: ["permissionConfirmed"], message: "Publication requires permission" });

const blocks = {
  home: ["hero", "intro", "services", "features"],
  about: ["intro", "vision", "mission", "goals", "features"],
  courses: ["intro"],
  teachers: ["intro"],
  reviews: ["intro"],
  contact: ["intro"],
} as const;

const pageTranslation = z.object({ heading: optionalText(250), text: optionalText(8000) }).strict();
export const pageSchema = z.object({
  pageKey: z.enum(["home", "about", "courses", "teachers", "reviews", "contact"]),
  blockKey: code,
  enabled: z.boolean().default(false),
  sortOrder: order,
  translations: bilingual(pageTranslation),
}).strict().superRefine((value, ctx) => {
  if (!(blocks[value.pageKey] as readonly string[]).includes(value.blockKey))
    ctx.addIssue({ code: "custom", path: ["blockKey"], message: "Unknown page block" });
  if (value.enabled && Object.values(value.translations).some((item) => !item.heading && !item.text))
    ctx.addIssue({ code: "custom", path: ["translations"], message: "Enabled blocks require approved text" });
});

export const pagingSchema = z.object({
  page: z.coerce.number().int().min(1).max(1000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  q: z.string().trim().max(100).default(""),
}).strict();

export const publicCourseQuerySchema = pagingSchema.extend({
  locale: localeSchema.default("ar"),
  stageId: idSchema.optional(),
  subjectId: idSchema.optional(),
  gradeId: idSchema.optional(),
  age: z.coerce.number().int().min(4).max(120).optional(),
  ageGroup: z.enum(catalogueAgeBands).optional(),
  slug: courseTranslation.shape.slug.optional(),
}).strict().refine(v=>!(v.age!==undefined&&v.ageGroup!==undefined),{path:["ageGroup"],message:"Choose one age filter"});
export type Paging = z.infer<typeof pagingSchema>;
export type PublicCourseQuery = z.infer<typeof publicCourseQuerySchema>;

const publicPhone = z.string().trim().regex(/^\+[1-9]\d{7,14}$/).nullable().default(null);
export const contactSchema = z.object({
  academyNameAr: text(180), academyNameEn: text(180),
  officialPhone: publicPhone, whatsappPhone: publicPhone,
  email: z.email().max(254).nullable().default(null),
  hours: bilingual(optionalText(2000)),
}).strict();

const platformHosts = {
  facebook: ["facebook.com", "www.facebook.com", "m.facebook.com", "fb.com"],
  instagram: ["instagram.com", "www.instagram.com"],
  tiktok: ["tiktok.com", "www.tiktok.com", "vm.tiktok.com"],
  youtube: ["youtube.com", "www.youtube.com", "youtu.be"],
  linkedin: ["linkedin.com", "www.linkedin.com"],
  telegram: ["t.me", "telegram.me"],
  x: ["x.com", "www.x.com", "twitter.com", "www.twitter.com"],
} as const;
export const socialSchema = z.object({
  platform: z.enum(["facebook", "instagram", "tiktok", "youtube", "linkedin", "telegram", "x"]),
  url: z.string().trim().min(1).max(1024),
  enabled: z.boolean().default(false),
  sortOrder: order,
}).strict().refine((value) => {
  try {
    const url = new URL(value.url);
    return url.protocol === "https:" && !url.username && !url.password && !url.port &&
      (platformHosts[value.platform] as readonly string[]).includes(url.hostname) && url.pathname !== "/";
  } catch { return false; }
}, { path: ["url"], message: "Expected an approved HTTPS platform URL" });
