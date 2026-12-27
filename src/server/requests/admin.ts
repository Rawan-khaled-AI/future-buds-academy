import "server-only";
import { z } from "zod";
import { getDatabase } from "@/server/database/client";
import { AppError } from "@/lib/app-error";
import { type Prisma } from "@/generated/prisma/client";
import { buildWhatsAppLink, renderTemplate } from "./whatsapp";
import {
  deleteSchema, statusSchema, whatsappSchema, registrationCorrectionSchema, inquiryCorrectionSchema,
  templateSchema, publishPolicySchema, type SearchInput, type RequestResource,
} from "./schemas";

const db = getDatabase;
function parse<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (!result.success) throw new AppError("VALIDATION_ERROR");
  return result.data;
}
// Explicit private projections, excluding the idempotency token.
const regSelect = {
  id: true, studentName: true, ageYears: true, ageGroup: true, stageId: true, gradeId: true,
  guardianName: true, guardianPhone: true, whatsappPhone: true, notes: true, courseId: true,
  stageLabelSnapshot: true, gradeLabelSnapshot: true, courseLabelSnapshot: true, subjectLabelSnapshot: true,
  locale: true, consentVersion: true, consentActor: true, consentAt: true, status: true, createdAt: true, updatedAt: true,
} as const;
const inqSelect = {
  id: true, name: true, topic: true, message: true, phone: true, whatsappPhone: true,
  locale: true, status: true, createdAt: true, updatedAt: true,
} as const;
const order = [{createdAt: "desc" as const}, {id: "desc" as const}];
export async function listRequests(resource: RequestResource, query: SearchInput, id?: string) {
  const bounds = {skip: (query.page - 1) * query.limit, take: query.limit};
  const common = { ...(id ? {id} : {}), ...(query.status ? {status: query.status} : {}) };
  const term = query.q;
  if (resource === "registrations") {
    const where: Prisma.RegistrationWhereInput = {...common, ...(query.stageId ? {stageId: query.stageId} : {}),
      ...(term ? {OR: [{studentName: {contains: term}}, {guardianName: {contains: term}}, {whatsappPhone: {contains: term}},
        {guardianPhone: {contains: term}}, {courseLabelSnapshot: {contains: term}}, {subjectLabelSnapshot: {contains: term}}]} : {})};
    return {items: await db().registration.findMany({where, ...bounds, orderBy: order, select: regSelect}),
      total: await db().registration.count({where})};
  }
  if (query.stageId) throw new AppError("VALIDATION_ERROR");
  const where: Prisma.InquiryWhereInput = {...common, ...(term ? {OR: [
    {name: {contains: term}}, {topic: {contains: term}}, {phone: {contains: term}}, {whatsappPhone: {contains: term}},
  ]} : {})};
  return {items: await db().inquiry.findMany({where, ...bounds, orderBy: order, select: inqSelect}),
    total: await db().inquiry.count({where})};
}
export async function overview() {
  const d = db();
  const [registrations, newRegistrations, inquiries, newInquiries] = await Promise.all([
    d.registration.count(), d.registration.count({where: {status: "NEW"}}),
    d.inquiry.count(), d.inquiry.count({where: {status: "NEW"}}),
  ]);
  return {registrations, newRegistrations, inquiries, newInquiries};
}
export async function requestWhatsApp(resource: RequestResource, id: string) {
  let phone: string | null;
  let locale: "ar" | "en";
  let values: Record<string, string | null>;
  const purpose = resource === "registrations" ? "REGISTRATION_FOLLOWUP" : "INQUIRY_FOLLOWUP";
  if (resource === "registrations") {
    const row = await db().registration.findUniqueOrThrow({where: {id}, select: regSelect});
    phone = row.whatsappPhone;
    locale = row.locale;
    values = {studentName: row.studentName, grade: row.gradeLabelSnapshot, subject: row.subjectLabelSnapshot,
      course: row.courseLabelSnapshot, stage: row.stageLabelSnapshot};
  } else {
    const row = await db().inquiry.findUniqueOrThrow({where: {id}, select: inqSelect});
    phone = row.whatsappPhone;
    locale = row.locale;
    values = {name: row.name, topic: row.topic};
  }
  if (!phone) return {url: null};
  const template = await db().messageTemplate.findUnique({where: {purpose_locale: {purpose, locale}}});
  const text = template ? renderTemplate(purpose, template.content, values, locale) : null;
  return {url: text ? buildWhatsAppLink(phone, text) : null};
}
export async function mutateRequest(actorId: string, resource: RequestResource, body: unknown) {
  const {action} = parse(z.object({action: z.enum(["status", "delete", "correct", "whatsapp"])}), body);
  if (action === "whatsapp") return requestWhatsApp(resource, parse(whatsappSchema, body).id);
  return db().$transaction(async tx => {
    let id: string;
    if (action === "status") {
      const data = parse(statusSchema, body); id = data.id;
      if (resource === "registrations") await tx.registration.update({where: {id}, data: {status: data.status}});
      else await tx.inquiry.update({where: {id}, data: {status: data.status}});
    } else if (action === "delete") {
      id = parse(deleteSchema, body).id;
      if (resource === "registrations") await tx.registration.delete({where: {id}});
      else await tx.inquiry.delete({where: {id}});
    } else if (resource === "registrations") {
      const {id: key, action: _action, ...data} = parse(registrationCorrectionSchema, body); id = key;
      void _action;
      await tx.registration.update({where: {id}, data});
    } else {
      const {id: key, action: _action, ...data} = parse(inquiryCorrectionSchema, body); id = key;
      void _action;
      await tx.inquiry.update({where: {id}, data});
    }
    await tx.auditEvent.create({data: {actorId, action: "REQUEST_" + action.toUpperCase(), entityType: resource, entityId: id}});
    return {ok: true};
  });
}
export async function listTemplates() {
  return {items: await db().messageTemplate.findMany({orderBy: [{purpose: "asc"}, {locale: "asc"}], take: 6})};
}
export async function saveTemplate(actorId: string, body: unknown) {
  const data = parse(templateSchema, body);
  return db().$transaction(async tx => {
    const row = await tx.messageTemplate.upsert({where: {purpose_locale: {purpose: data.purpose, locale: data.locale}},
      create: data, update: {content: data.content}});
    await tx.auditEvent.create({data: {actorId, action: "TEMPLATE_UPDATE", entityType: "message-template", entityId: row.id}});
    return {ok: true};
  });
}
export async function listPolicies() {
  return {items: await db().privacyPolicyVersion.findMany({orderBy: [{publishedAt: "desc"}, {version: "desc"}], take: 50})};
}
export async function publishPolicy(actorId: string, body: unknown) {
  const data = parse(publishPolicySchema, body);
  return db().$transaction(async tx => {
    const publishedAt = new Date();
    await tx.privacyPolicyVersion.createMany({data: (["ar", "en"] as const).map(locale => ({
      version: data.version, locale, ...data.translations[locale], publishedAt,
    }))});
    await tx.auditEvent.create({data: {actorId, action: "PRIVACY_PUBLISH", entityType: "privacy-policy", entityId: data.version}});
    return {ok: true};
  });
}
