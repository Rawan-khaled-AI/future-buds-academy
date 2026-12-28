import "server-only";
import { getDatabase } from "@/server/database/client";
import { Prisma } from "@/generated/prisma/client";
import { AppError } from "@/lib/app-error";
import { academyWhatsAppPhone } from "@/server/config/academy";
import { consumeRequestAttempt } from "./limits";
import { buildWhatsAppLink } from "./whatsapp";
import { validTemplate, type RegistrationInput, type InquiryInput } from "./schemas";

type Locale = "ar" | "en";
const label = (v: {nameAr: string; nameEn: string}, locale: Locale) => locale === "ar" ? v.nameAr : v.nameEn;
const policyOrder = [{publishedAt: "desc" as const}, {version: "desc" as const}];

// A local-only questionnaire preview must never enable live intake.
function policyWhere(locale: Locale): Prisma.PrivacyPolicyVersionWhereInput {
  let local = false;
  try {
    const origin = new URL(process.env.APP_BASE_URL ?? "");
    local = origin.protocol === "http:" && ["localhost", "127.0.0.1"].includes(origin.hostname);
  } catch { /* fail closed */ }
  return {locale, publishedAt: {not: null}, ...(local ? {} : {version: {not: {startsWith: "local-preview-"}}})};
}
export async function currentPrivacy(locale: Locale) {
  return getDatabase().privacyPolicyVersion.findFirst({
    where: policyWhere(locale), orderBy: policyOrder,
    select: {version: true, locale: true, policyText: true, guardianConsentText: true, adultConsentText: true},
  });
}
export async function publicWhatsApp(locale: Locale) {
  const phone = academyWhatsAppPhone();
  if (!phone) return {url: null};
  const template = await getDatabase().messageTemplate.findUnique({
    where: {purpose_locale: {purpose: "PUBLIC_CONTACT", locale}},
  });
  return {url: template && validTemplate("PUBLIC_CONTACT", template.content)
    ? buildWhatsAppLink(phone, template.content) : null};
}

function ageRange(input: RegistrationInput): [number, number] {
  if (input.ageYears !== null) return [input.ageYears, input.ageYears];
  switch (input.ageGroup) {
    case "4-6": return [4, 6];
    case "7-11": return [7, 11];
    case "12-14": return [12, 14];
    case "15-17": return [15, 17];
    case "18+": return [18, 120];
    default: throw new AppError("VALIDATION_ERROR");
  }
}
function isConcurrencyError(error: unknown) {
  return error instanceof Prisma.PrismaClientKnownRequestError && ["P2002", "P2034"].includes(error.code);
}
export async function submitRegistration(input: RegistrationInput) {
  const db = getDatabase();
  await consumeRequestAttempt("REGISTRATION", input.whatsappPhone);
  try {
    await db.$transaction(async tx => {
      // Same opaque token on retry: acknowledge without revealing original details.
      if (await tx.registration.findUnique({where: {requestToken: input.requestToken}, select: {id: true}})) return;
      const policy = await tx.privacyPolicyVersion.findFirst({
        where: policyWhere(input.locale), orderBy: policyOrder,
      });
      if (!policy || policy.version !== input.consentVersion ||
        (input.consentActor === "ADULT_LEARNER" && !policy.adultConsentText))
        throw new AppError("CONFLICT");

      const stage = await tx.educationStage.findFirst({
        where: {id: input.stageId, active: true},
        include: {grades: {where: {active: true}, select: {id: true, nameAr: true, nameEn: true}}},
      });
      if (!stage) throw new AppError("VALIDATION_ERROR");
      const grade = stage.grades.find(row => row.id === input.gradeId);
      if ((stage.grades.length > 0 && !grade) || (input.gradeId && !grade))
        throw new AppError("VALIDATION_ERROR");

      let courseLabelSnapshot: string | null = null;
      let subjectLabelSnapshot: string | null = null;
      if (input.courseId) {
        const course = await tx.course.findFirst({
          where: {id: input.courseId, status: "PUBLISHED",
            subjects: {some: {}, none: {subject: {active: false}}},
            stages: {some: {stageId: stage.id}, none: {OR: [{stage: {active: false}},
              {grades: {some: {grade: {active: false}}}}]}},
          },
          include: {translations: {where: {locale: input.locale}},
            subjects: {orderBy: {subjectId: "asc"}, include: {subject: true}},
            stages: {where: {stageId: stage.id}, include: {grades: true}},
          },
        });
        const association = course?.stages[0];
        const title = course?.translations[0]?.title;
        if (!course || !association || !title ||
          (association.grades.length > 0 && !association.grades.some(g => g.gradeId === grade?.id)))
          throw new AppError("VALIDATION_ERROR");
        const [min, max] = ageRange(input);
        if ((course.ageMin !== null && max < course.ageMin) || (course.ageMax !== null && min > course.ageMax))
          throw new AppError("VALIDATION_ERROR");
        courseLabelSnapshot = title;
        const names = course.subjects.map(s => label(s.subject, input.locale)).join("، ");
        // Respect the existing snapshot length without splitting surrogate pairs.
        subjectLabelSnapshot = names.length <= 250 ? names : Array.from(names).slice(0, 120).join("") + "…";
      }
      await tx.registration.create({data: {
        requestToken: input.requestToken, locale: input.locale, studentName: input.studentName,
        ageYears: input.ageYears, ageGroup: input.ageGroup, stageId: stage.id, gradeId: grade?.id ?? null,
        guardianName: input.guardianName, guardianPhone: input.guardianPhone, whatsappPhone: input.whatsappPhone,
        notes: input.notes, courseId: input.courseId, stageLabelSnapshot: label(stage, input.locale),
        gradeLabelSnapshot: grade ? label(grade, input.locale) : null, courseLabelSnapshot, subjectLabelSnapshot,
        consentVersion: policy.version, consentActor: input.consentActor, consentAt: new Date(),
      }});
    }, {isolationLevel: "Serializable", timeout: 10_000, maxWait: 5000});
  } catch (error) {
    if (isConcurrencyError(error)) {
      if (await db.registration.findUnique({where: {requestToken: input.requestToken}, select: {id: true}})) return;
      throw new AppError("CONFLICT");
    }
    throw error;
  }
}

export async function submitInquiry(input: InquiryInput) {
  const db = getDatabase();
  await consumeRequestAttempt("INQUIRY", input.whatsappPhone ?? input.phone ?? undefined);
  // Do not collect messages before the approved privacy notice is available.
  if (!await currentPrivacy(input.locale)) throw new AppError("CONFLICT");
  try {
    await db.inquiry.create({data: input});
  } catch (error) {
    if (isConcurrencyError(error) && await db.inquiry.findUnique({
      where: {requestToken: input.requestToken}, select: {id: true},
    })) return;
    throw error;
  }
}
