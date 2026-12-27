import {describe,it,expect} from "vitest";
import {initialValues,buildPayload} from "@/lib/admin/content-forms";
import {whatsappUrl} from "@/lib/admin/api";
import {isSection} from "@/lib/admin/sections";
describe("admin write-payload mapping",()=>{
 it("keeps optional blank values and defaults for drafts",()=>{
  const v=initialValues("courses",null);
  for(const locale of ["ar","en"]){v["translations."+locale+".slug"]="course-"+locale;v["translations."+locale+".title"]="Test";}
  const result=buildPayload("courses",v);
  expect(result.success).toBe(true);
  if(result.success)expect(result.data).toMatchObject({status:"DRAFT",price:null,showPrice:false,stageIds:[],gradeIds:[],teacherIds:[],subjectIds:[]});
 });
 it("preserves relationships, dates and optional hidden price while stripping DB-managed fields",()=>{
  const row={id:"course1",status:"PUBLISHED",sortOrder:2,price:"20.50",currency:"EGP",showPrice:false,ageMin:4,ageMax:12,imageId:"media-1",
    translations:[{locale:"ar",slug:"ar-course",title:"عربي"},{locale:"en",slug:"en-course",title:"English"}],
    stages:[{stageId:"s1",grades:[{gradeId:"g1"}]}],subjects:[{subjectId:"m1"}],teachers:[{teacherId:"t1"}]};
  const result=buildPayload("courses",initialValues("courses",row));
  expect(result.success).toBe(true);
  if(result.success){expect(result.data).toMatchObject({price:"20.50",showPrice:false,stageIds:["s1"],gradeIds:["g1"],subjectIds:["m1"],teacherIds:["t1"]});expect(result.data).not.toHaveProperty("imageId");expect(result.data).not.toHaveProperty("id");}
 });
 it("normalizes contact settings and nested bilingual hours",()=>{
  const v=initialValues("settings",{value:{academyNameAr:"اسم",academyNameEn:"Name",officialPhone:null,whatsappPhone:"+201000000000",hours:{ar:"",en:"9 AM"}}});
  const result=buildPayload("settings",v);expect(result.success).toBe(true);
  if(result.success)expect(result.data).toMatchObject({officialPhone:null,email:null,hours:{ar:null,en:"9 AM"}});
 });
 it("rejects publishing without classification and without testimonial permission",()=>{
  const v=initialValues("reviews",null);v.status="PUBLISHED";v["translations.ar.text"]="Test";v["translations.en.text"]="Test";
  expect(buildPayload("reviews",v).success).toBe(false);
  const c=initialValues("courses",null);c.status="PUBLISHED";
  expect(buildPayload("courses",c).success).toBe(false);
 });
 it("allows only known navigation sections and fixed WhatsApp destination",()=>{
  expect(isSection("registrations")).toBe(true);expect(isSection("../login")).toBe(false);
  expect(whatsappUrl("https://wa.me/201000000000?text=hello")).toContain("wa.me");
  expect(whatsappUrl("javascript:alert(1)")).toBeNull();expect(whatsappUrl("https://wa.me.evil.test/201000000000")).toBeNull();
 });
});
