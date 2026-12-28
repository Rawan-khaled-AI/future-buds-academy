import {describe, expect, it} from "vitest";
import {registrationSchema, inquirySchema, publishPolicySchema, templateSchema, deleteSchema} from "@/server/requests/schemas";
import {buildWhatsAppLink, renderTemplate} from "@/server/requests/whatsapp";

const registration = {requestToken: "bdc817c3-7899-4e73-82b7-a9f492e9e501", locale: "ar", studentName: "Synthetic",
  ageYears: 10, stageId: "stage-1", gradeId: "grade-1", guardianPhone: "+201000000000", whatsappPhone: "+201000000000",
  consentVersion: "v1", consentActor: "GUARDIAN", consentAccepted: true};
describe("registration input", () => {
  it("accepts minimum form and optional notes", () => {
    const data = registrationSchema.parse(registration);
    expect(data.notes).toBeNull();
    expect(data.guardianName).toBeNull();
    expect(data.courseId).toBeNull();
    expect(registrationSchema.parse({...registration, notes: "comment"}).notes).toBe("comment");
  });
  it.each([
    {ageYears: null}, {ageGroup: "7-11"}, {ageYears: 3}, {ageYears: 121}, {ageYears: 8.5},
    {consentActor: "ADULT_LEARNER"}, {consentAccepted: false}, {whatsappPhone: "01000000000"},
    {guardianPhone: undefined}, {guardianPhone: null}, {guardianPhone: ""}, {guardianPhone: "01000000000"},
    {email: "other@example.invalid"}, {notes: "x".repeat(1001)}, {studentName: ""}, {requestToken: "guess"},
  ])("rejects invalid payload %j", changes => {
    expect(registrationSchema.safeParse({...registration, ...changes}).success).toBe(false);
  });
  it("accepts an adult or an age group", () => {
    expect(registrationSchema.safeParse({...registration, ageYears: 18, consentActor: "ADULT_LEARNER"}).success).toBe(true);
    expect(registrationSchema.safeParse({...registration, ageYears: null, ageGroup: "18+", consentActor: "ADULT_LEARNER"}).success).toBe(true);
    expect(registrationSchema.safeParse({...registration, ageYears: null, ageGroup: "15-17", consentActor: "ADULT_LEARNER"}).success).toBe(false);
  });
});
describe("inquiry and approval", () => {
  const inquiry = {requestToken: registration.requestToken, locale: "en", name: "Synthetic", topic: "Question", message: "Message", phone: "+12025550123"};
  it("requires a valid phone and keeps WhatsApp optional", () => {
    expect(inquirySchema.parse({...inquiry, phone: "+12025550123"})).toMatchObject({phone: "+12025550123", whatsappPhone: null});
    expect(inquirySchema.safeParse({...inquiry, phone: "+12025550123", whatsappPhone: "+12025550123"}).success).toBe(true);
    for (const phone of [undefined, null, "", "01234567890", "https://example.invalid"]) {
      expect(inquirySchema.safeParse({...inquiry, phone, whatsappPhone: "+12025550123"}).success).toBe(false);
    }
  });
  it("rejects missing message, extra email and excessive size", () => {
    expect(inquirySchema.safeParse({...inquiry, message: ""}).success).toBe(false);
    expect(inquirySchema.safeParse({...inquiry, email: "x"}).success).toBe(false);
    expect(inquirySchema.safeParse({...inquiry, message: "x".repeat(4001)}).success).toBe(false);
  });
  it("requires approved bilingual policy and explicit deletion confirmation", () => {
    const policy = {policyText: "Example", guardianConsentText: "Example"};
    expect(publishPolicySchema.safeParse({version: "v1", approved: true, translations: {ar: policy, en: policy}}).success).toBe(true);
    expect(publishPolicySchema.safeParse({version: "v1", approved: false, translations: {ar: policy, en: policy}}).success).toBe(false);
    expect(publishPolicySchema.safeParse({version: "v1", approved: true, translations: {ar: policy}}).success).toBe(false);
    expect(deleteSchema.safeParse({action: "delete", id: "example", confirmed: false}).success).toBe(false);
  });
});
describe("WhatsApp", () => {
  it("encodes text in a fixed wa.me destination", () => {
    const url = new URL(buildWhatsAppLink("+201000000000", "مرحبا & +\nhello")!);
    expect(url.origin).toBe("https://wa.me");
    expect(url.pathname).toBe("/201000000000");
    expect(url.searchParams.get("text")).toBe("مرحبا & +\nhello");
    expect(buildWhatsAppLink("https://evil.example", "hi")).toBeNull();
    expect(buildWhatsAppLink("+201000000000", "")).toBeNull();
  });
  it("uses saved names and neutral missing context; doesn't interpret inserted text", () => {
    expect(renderTemplate("REGISTRATION_FOLLOWUP", "{studentName} - {grade} - {subject}",
      {studentName: "A {grade}", grade: "1"}, "en")).toBe("A {grade} - 1 - Not specified yet");
  });
  it.each(["{email}", "{unknown}", "{{grade}}", "{grade", "{GRADE}"])("rejects invalid placeholders: %s", content => {
    expect(templateSchema.safeParse({purpose: "REGISTRATION_FOLLOWUP", locale: "ar", content}).success).toBe(false);
  });
  it("separates public and admin messages", () => {
    expect(templateSchema.safeParse({purpose: "PUBLIC_CONTACT", locale: "en", content: "Hello"}).success).toBe(true);
    expect(templateSchema.safeParse({purpose: "PUBLIC_CONTACT", locale: "en", content: "{studentName}"}).success).toBe(false);
    expect(templateSchema.safeParse({purpose: "INQUIRY_FOLLOWUP", locale: "en", content: "{name} {topic}"}).success).toBe(true);
  });
});
