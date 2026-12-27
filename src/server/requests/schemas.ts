import { z } from "zod";
import { idSchema, localeSchema } from "@/server/content/schemas";

const text = (max: number) => z.string().trim().min(1).max(max);
const nullableText = (max: number) => z.string().trim().max(max).nullable().optional().transform(v => v || null);
export const phoneSchema = z.string().trim().regex(/^\+[1-9]\d{7,14}$/);
const optionalPhone = phoneSchema.nullable().optional().transform(v => v ?? null);
export const versionSchema = z.string().min(1).max(64).regex(/^[A-Za-z0-9_-]+$/);
export const ageGroups = ["4-6", "7-11", "12-14", "15-17", "18+"] as const;
export const tokenSchema = z.uuid().transform(v => v.toLowerCase());
const base = { requestToken: tokenSchema, locale: localeSchema };
export const registrationSchema = z.object({
  ...base, studentName: text(160), ageYears: z.number().int().min(4).max(120).nullable().default(null),
  ageGroup: z.enum(ageGroups).nullable().default(null),
  stageId: idSchema, gradeId: idSchema.nullable().default(null), courseId: idSchema.nullable().default(null),
  guardianName: nullableText(160), guardianPhone: optionalPhone, whatsappPhone: phoneSchema,
  notes: nullableText(1000), consentVersion: versionSchema,
  consentActor: z.enum(["GUARDIAN", "ADULT_LEARNER"]), consentAccepted: z.literal(true),
}).strict().superRefine((v, ctx) => {
  if ((v.ageYears === null) === (v.ageGroup === null))
    ctx.addIssue({ code: "custom", path: ["ageYears"], message: "Exactly one age representation" });
  if (v.consentActor === "ADULT_LEARNER" && !(v.ageYears !== null ? v.ageYears >= 18 : v.ageGroup === "18+"))
    ctx.addIssue({ code: "custom", path: ["consentActor"], message: "Guardian required for minors" });
});
export const inquirySchema = z.object({
  ...base, name: text(160), topic: text(200), message: text(4000), phone: optionalPhone, whatsappPhone: optionalPhone,
}).strict();

export const requestStatus = z.enum(["NEW", "CONTACTED"]);
export const searchSchema = z.object({
  action: z.literal("search"), page: z.number().int().min(1).max(1000).default(1),
  limit: z.number().int().min(1).max(50).default(20), q: z.string().trim().max(100).default(""),
  status: requestStatus.optional(), stageId: idSchema.optional(),
}).strict();
export const statusSchema = z.object({action: z.literal("status"), id: idSchema, status: requestStatus}).strict();
export const deleteSchema = z.object({action: z.literal("delete"), id: idSchema, confirmed: z.literal(true)}).strict();
export const whatsappSchema = z.object({action: z.literal("whatsapp"), id: idSchema}).strict();
export const registrationCorrectionSchema = z.object({
  action: z.literal("correct"), id: idSchema, studentName: text(160),
  guardianName: nullableText(160), guardianPhone: optionalPhone, whatsappPhone: phoneSchema, notes: nullableText(1000),
}).strict();
export const inquiryCorrectionSchema = z.object({
  action: z.literal("correct"), id: idSchema, name: text(160), phone: optionalPhone, whatsappPhone: optionalPhone,
}).strict();
export const purposes = ["PUBLIC_CONTACT", "REGISTRATION_FOLLOWUP", "INQUIRY_FOLLOWUP"] as const;
export type Purpose = typeof purposes[number];
const allowlist = {
  PUBLIC_CONTACT: [],
  REGISTRATION_FOLLOWUP: ["studentName", "grade", "subject", "course", "stage"],
  INQUIRY_FOLLOWUP: ["name", "topic"],
} as const;

export function validTemplate(purpose: Purpose, content: string) {
  const tokens = [...content.matchAll(/\{([A-Za-z]+)\}/g)];
  return tokens.every(t => (allowlist[purpose] as readonly string[]).includes(t[1])) &&
    !/[{}]/.test(content.replace(/\{[A-Za-z]+\}/g, ""));
}
export const templateSchema = z.object({
  purpose: z.enum(purposes), locale: localeSchema, content: text(1200),
}).strict().refine(v => validTemplate(v.purpose, v.content), {path: ["content"], message: "Unknown placeholder"});
const policyTranslation = z.object({
  policyText: text(12000), guardianConsentText: text(2000), adultConsentText: nullableText(2000),
}).strict();
export const publishPolicySchema = z.object({
  version: versionSchema, approved: z.literal(true), translations: z.object({ar: policyTranslation, en: policyTranslation}).strict(),
}).strict();
export type RegistrationInput = z.infer<typeof registrationSchema>;
export type InquiryInput = z.infer<typeof inquirySchema>;
export type SearchInput = z.infer<typeof searchSchema>;
export type RequestResource = "registrations" | "inquiries";
