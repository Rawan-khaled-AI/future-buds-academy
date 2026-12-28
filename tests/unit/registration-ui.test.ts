import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {readFileSync} from "node:fs";
import {describe,expect,it} from "vitest";
import {RegistrationForm,InquiryForm} from "@/components/public/request-forms";
import {eligibleGrades,type Course,type Policy,type Taxonomy} from "@/lib/public/model";
const source=JSON.parse(readFileSync("content/academy-review.json","utf8")) as {stages:{code:string;nameAr:string;nameEn:string;grades:{code:string;nameAr:string;nameEn:string}[]}[]};
const policy:Policy={version:"test",locale:"ar",policyText:"Synthetic policy",guardianConsentText:"Synthetic guardian consent",adultConsentText:null};
function taxonomy(locale:"ar"|"en"):Taxonomy{return {stages:source.stages.map(s=>({id:s.code,code:s.code,name:locale==="ar"?s.nameAr:s.nameEn,grades:s.grades.map(g=>({id:g.code,name:locale==="ar"?g.nameAr:g.nameEn}))})),subjects:[]};}
describe("registration and admin entry",()=>{
  it("shows all approved stages for a general registration and dependent grade placeholder",()=>{
    for(const locale of ["ar","en"] as const){
      const t=taxonomy(locale);
      expect(t.stages.map(s=>s.grades.length)).toEqual([2,6,3,3,0]);
      const html=renderToStaticMarkup(createElement(RegistrationForm,{locale,taxonomy:t,course:null,initialPolicy:policy}));
      for(const s of t.stages)expect(html).toContain('value="'+s.id+'"');
      expect(html).toContain('name="gradeId" disabled');
      expect(html).toContain("registration-grid");
      expect(html).toContain(policy.guardianConsentText);
    }
  });
  it.each(["ar","en"] as const)("requires phone fields in both forms (%s)",locale=>{
    const registration=renderToStaticMarkup(createElement(RegistrationForm,{locale,taxonomy:taxonomy(locale),course:null,initialPolicy:policy}));
    const inquiry=renderToStaticMarkup(createElement(InquiryForm,{locale,initialPolicy:policy}));
    const input=(html:string,name:string)=>html.match(new RegExp('<input(?=[^>]*name="'+name+'")[^>]*>'))?.[0];
    expect(input(registration,"guardianPhone")).toMatch(/\brequired\b/);
    expect(input(registration,"whatsappPhone")).toMatch(/\brequired\b/);
    expect(input(inquiry,"phone")).toMatch(/\brequired\b/);
    expect(input(inquiry,"whatsappPhone")).toBeDefined();
    expect(input(inquiry,"whatsappPhone")).not.toMatch(/\brequired\b/);
  });
  it("shows only associated grades for selected course and offers general registration",()=>{
    const t=taxonomy("en");
    const stage=t.stages[1];
    const course:Course={id:"course",slug:"math",title:"Math",description:null,duration:null,schedule:null,studyMode:null,ageMin:6,ageMax:12,image:null,alternateSlugs:{},stages:[{...stage,grades:stage.grades.slice(0,2)}],subjects:[],teachers:[]};
    const html=renderToStaticMarkup(createElement(RegistrationForm,{locale:"en",taxonomy:t,course,initialPolicy:policy}));
    expect(html).toContain("General registration instead");
    expect(html).toContain('value="grade-1"');
    expect(html).toContain('value="grade-2"');
    expect(html).not.toContain('value="grade-3"');
    expect(html).not.toContain('value="secondary"');
    expect(eligibleGrades(stage,null)).toHaveLength(6);
  });
  it("replaces header registration with the existing admin login and hides office hours from public pages",()=>{
    const header=readFileSync("src/components/public/layout/header.tsx","utf8");
    const layout=readFileSync("src/app/[locale]/(public)/layout.tsx","utf8");
    expect(header).toContain('href={"/"+locale+"/admin/login"}');
    expect(header).not.toContain("RequestLink");
    expect(layout).not.toContain("contact.hours");
    expect(readFileSync("src/app/[locale]/(public)/[section]/page.tsx","utf8")).not.toContain("contact.hours");
  });
});
