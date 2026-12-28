import {describe,it,expect} from "vitest";
import content from "../../content/academy-review.json";
import {pageSchema,stageSchema,gradeSchema,subjectSchema,courseSchema,contactSchema,socialSchema} from "@/server/content/schemas";
import {templateSchema} from "@/server/requests/schemas";
describe("client content onboarding payloads",()=>{
  it("matches current strict API schemas",()=>{
    for(const p of content.pages)expect(pageSchema.safeParse(p).success).toBe(true);
    for(const row of content.stages){
      const {grades,ageMin,ageMax,...stage}=row;
      expect(stageSchema.safeParse(stage).success).toBe(true);
      expect(ageMin).toBeGreaterThanOrEqual(4);
      expect(ageMax===null||ageMax>=ageMin).toBe(true);
      for(const g of grades)expect(gradeSchema.safeParse({...g,stageId:"stage"}).success).toBe(true);
    }
    for(const s of content.subjects)expect(subjectSchema.safeParse(s).success).toBe(true);
    expect(contactSchema.safeParse(content.contact).success).toBe(true);
    expect(content.contact.whatsappPhone).toBeNull();
    for(const s of content.socials)expect(socialSchema.safeParse(s).success).toBe(true);
    for(const t of content.templates)expect(templateSchema.safeParse(t).success).toBe(true);
    for(const c of content.courses){
      const stage=content.stages.find(s=>s.code===c.stageCode);
      if(c.stageCode)expect(stage).toBeDefined();if(c.subjectCode)expect(content.subjects.some(s=>s.code===c.subjectCode)).toBe(true);
      const stageCodes=c.stageCodes??(c.stageCode?[c.stageCode]:[]);
      const gradeCodes=c.gradeCodes??[];
      expect(stageCodes.every(code=>content.stages.some(s=>s.code===code))).toBe(true);
      expect(gradeCodes.every(code=>content.stages.some(s=>stageCodes.includes(s.code)&&s.grades.some(g=>g.code===code)))).toBe(true);
      const payload={translations:{ar:{slug:c.slug,title:c.titleAr,...c.details?.ar},en:{slug:c.slug,title:c.titleEn,...c.details?.en}},stageIds:stageCodes,subjectIds:c.subjectCode?[c.subjectCode]:[],gradeIds:gradeCodes,ageMin:Object.hasOwn(c,"ageMin")?c.ageMin:stage?.ageMin??null,ageMax:Object.hasOwn(c,"ageMax")?c.ageMax:stage?.ageMax??null,showPrice:false};
      expect(courseSchema.safeParse({...payload,status:"DRAFT"}).success).toBe(true);
      if(stageCodes.length&&c.subjectCode)expect(courseSchema.safeParse({...payload,status:"PUBLISHED"}).success).toBe(true);
    }
  });
});
