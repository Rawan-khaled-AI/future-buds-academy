import { describe, expect, it } from "vitest";
import { courseSchema, reviewSchema, pageSchema, stageSchema, socialSchema, contactSchema, publicCourseQuerySchema } from "@/server/content/schemas";

const translation = { slug: "synthetic-course", title: "Synthetic course" };
const course = { translations: { ar: translation, en: translation } };

describe("content validation", () => {
  it("defaults unpublished content and optional fields safely", () => {
    const result = courseSchema.parse(course);
    expect(result.status).toBe("DRAFT");
    expect(result.showPrice).toBe(false);
    expect(result.price).toBeNull();
    expect(result.translations.ar.description).toBeNull();
  });

  it.each([
    { price: "-10", currency: "AED" },
    { price: "10.123", currency: "AED" },
    { price: "10", currency: null },
    { showPrice: true },
    { ageMin: 12, ageMax: 6 },
    { ageMin: 3 },
    { stageIds: ["x", "x"] },
    { gradeIds: ["x"] },
    { status: "PUBLISHED" },
    { actorId: "forged" },
    { imageId: "../unverified-storage" },
  ])("rejects invalid course configuration", (payload) => {
    expect(courseSchema.safeParse({ ...course, ...payload }).success).toBe(false);
  });

  it("allows optional image IDs but never arbitrary URLs", () => {
    expect(courseSchema.parse(course)).not.toHaveProperty("imageId");
    expect(courseSchema.parse({...course,imageId:"image-1"}).imageId).toBe("image-1");
    expect(courseSchema.parse({...course,imageId:null}).imageId).toBeNull();
    expect(courseSchema.safeParse({...course,imageId:"https://example.invalid/image"}).success).toBe(false);
  });
  it("accepts classified bilingual courses and decimal money without floating arithmetic", () => {
    const result = courseSchema.parse({
      ...course, status: "PUBLISHED", subjectIds: ["subject"], stageIds: ["stage"],
      price: "25.50", currency: "AED", showPrice: true, ageMin: 4, ageMax: 6,
    });
    expect(result.price).toBe("25.50");
  });

  it("requires both languages and safe slugs", () => {
    expect(courseSchema.safeParse({ translations: { ar: translation } }).success).toBe(false);
    expect(courseSchema.safeParse({ translations: { ar: { ...translation, slug: "../secret" }, en: translation } }).success).toBe(false);
    expect(courseSchema.safeParse({ translations: { ar: { ...translation, slug: "تأسيس-عربي" }, en: translation } }).success).toBe(true);
  });

  it("requires explicit review publication permission", () => {
    const input = { status: "PUBLISHED", translations: { ar: { text: "اختبار" }, en: { text: "Test" } } };
    expect(reviewSchema.safeParse(input).success).toBe(false);
    expect(reviewSchema.safeParse({ ...input, permissionConfirmed: true }).success).toBe(true);
    expect(reviewSchema.safeParse({...input,imageId:"image-1"}).success).toBe(false);
    expect(reviewSchema.safeParse({...input,imageId:"image-1",permissionConfirmed:true}).success).toBe(true);
  });

  it("allows only predefined page blocks and plain localized fields", () => {
    const translations = { ar: { text: "اختبار" }, en: { text: "Test" } };
    expect(pageSchema.safeParse({ pageKey: "home", blockKey: "intro", translations, enabled: true }).success).toBe(true);
    expect(pageSchema.safeParse({ pageKey: "home", blockKey: "custom-script", translations }).success).toBe(false);
    expect(pageSchema.safeParse({ pageKey: "home", blockKey: "intro", translations: { ar: {}, en: {} }, enabled: true }).success).toBe(false);
  });

  it("rejects invalid taxonomy codes and unexpected fields", () => {
    expect(stageSchema.safeParse({ code: "../x", nameAr: "اختبار", nameEn: "Test" }).success).toBe(false);
    expect(stageSchema.safeParse({ code: "test", nameAr: "اختبار", nameEn: "Test", id: "forged" }).success).toBe(false);
  });

  it.each(["javascript:alert(1)", "http://instagram.com/account", "https://instagram.com.evil.example/account",
    "https://user:pass@instagram.com/account", "https://facebook.com/account", "https://instagram.com/"])(
    "rejects unsafe or mismatched social links", (url) => {
      expect(socialSchema.safeParse({ platform: "instagram", url }).success).toBe(false);
    },
  );

  it("accepts approved social hosts and hides unconfigured contact data", () => {
    expect(socialSchema.parse({ platform: "instagram", url: "https://www.instagram.com/example/" }).enabled).toBe(false);
    const result = contactSchema.parse({ academyNameAr: "اختبار", academyNameEn: "Test", hours: { ar: "", en: "" } });
    expect(result.whatsappPhone).toBeNull();
    expect(result.hours).toEqual({ ar: null, en: null });
  });

  it("bounds public query parameters", () => {
    expect(publicCourseQuerySchema.parse({ age: "9", limit: "10" }).age).toBe(9);
    expect(publicCourseQuerySchema.safeParse({ page: "0" }).success).toBe(false);
    expect(publicCourseQuerySchema.safeParse({ limit: "500" }).success).toBe(false);
    expect(publicCourseQuerySchema.safeParse({ locale: "fr" }).success).toBe(false);
    expect(publicCourseQuerySchema.safeParse({ private: "yes" }).success).toBe(false);
  });
});
