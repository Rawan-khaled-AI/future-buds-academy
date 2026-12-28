import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {readFileSync} from "node:fs";
import {describe,it,expect} from "vitest";
import {UploadImage,validImageFile,ContentImagePicker} from "@/components/admin/image-picker";
import {RequestStatusSelect} from "@/components/admin/requests";
import {WhatsAppContact} from "@/components/admin/whatsapp-contact";
describe("admin image and WhatsApp interface",()=>{
  it("accepts only supported image types under the existing limit",()=>{
    expect(validImageFile({type:"image/jpeg",size:8*1024*1024})).toBe(true);
    expect(validImageFile({type:"image/webp",size:1})).toBe(true);
    expect(validImageFile({type:"image/svg+xml",size:1})).toBe(false);
    expect(validImageFile({type:"image/png",size:0})).toBe(false);
    expect(validImageFile({type:"image/png",size:8*1024*1024+1})).toBe(false);
  });
  it("renders keyboard-accessible upload and inline picker without nested forms",()=>{
    const html=renderToStaticMarkup(createElement(UploadImage,{locale:"ar",onUploaded:()=>{}}));
    expect(html).toContain("اختيار صورة");
    expect(html).toContain('type="file"');
    expect(html).not.toContain("<form");
    const picker=renderToStaticMarkup(createElement(ContentImagePicker,{locale:"en",value:null,onChange:()=>{},onPending:()=>{}}));
    expect(picker).toContain("Or choose from the media library");
    expect(picker).not.toContain("<form");
  });
  it("adds a contact action to both types of request; missing phone is disabled",()=>{
    for(const resource of ["registrations","inquiries"] as const){
      const html=renderToStaticMarkup(createElement(WhatsAppContact,{locale:"ar",resource,id:"test",phone:"+12025550125"}));
      expect(html).toContain("تواصل واتساب");
      expect(html).not.toContain("disabled");
      const noPhone=renderToStaticMarkup(createElement(WhatsAppContact,{locale:"ar",resource,id:"test",phone:""}));
      expect(noPhone).toContain("disabled");
    }
    const source=readFileSync("src/components/admin/requests.tsx","utf8");
    expect(source.match(/<WhatsAppContact/g)).toHaveLength(2);
    expect(source).toContain("<RequestStatusSelect");
    expect(source).toContain("هل تم التواصل بالفعل؟");
    expect(source).not.toContain("تحديد كتم التواصل");
    expect(source).not.toContain("افتحي واتساب بحساب الأكاديمية الرسمي");
    expect(source.slice(source.indexOf("function RequestDetail"))).not.toContain('action:"status"');
  });
  it("renders the actual saved status and both choices in the request table",()=>{
    for(const resource of ["registrations","inquiries"] as const){
      for(const locale of ["ar","en"] as const){
        const html=renderToStaticMarkup(createElement(RequestStatusSelect,{locale,resource,id:"test",status:"CONTACTED",onSaved:()=>{}}));
        expect(html).toContain('value="NEW"');
        expect(html).toContain('value="CONTACTED" selected');
        expect(html).toContain(locale==="ar"?"تم التواصل":"Contacted");
        expect(html).toContain(locale==="ar"?"حالة الطلب":"Request status");
      }
    }
  });
});
