import "server-only";
import type {Metadata} from "next";
import {coursePath,path,safeSlug,text,type Locale,type Section} from "@/lib/public/model";
import {publicRelease} from "./indexing";

const names={ar:"أكاديمية براعم المستقبل",en:"Future Buds Academy"};
const descriptions:Record<Section|"home",Record<Locale,string>>={
  home:{ar:"تأسيس ومتابعة تعليمية مباشرة عن بُعد لجميع المراحل، من رياض الأطفال حتى الجامعة.",en:"Live online learning support from kindergarten through university."},
  about:{ar:"تعرّف على أكاديمية براعم المستقبل ورؤيتها ورسالتها وأهدافها التعليمية.",en:"Learn about Future Buds Academy, its vision, mission and educational goals."},
  courses:{ar:"استعرض برامج أكاديمية براعم المستقبل التعليمية حسب المرحلة والصف والمادة، واختر الكورس المناسب.",en:"Explore Future Buds Academy's educational courses by stage, grade and subject."},
  teachers:{ar:"تعرّف على معلمي أكاديمية براعم المستقبل وتخصصاتهم وخبراتهم المنشورة.",en:"Meet the teachers of Future Buds Academy and explore their published qualifications and specializations."},
  reviews:{ar:"اطّلع على آراء الطلاب وأولياء الأمور المنشورة لدى أكاديمية براعم المستقبل.",en:"Read published student and parent testimonials for Future Buds Academy."},
  contact:{ar:"تواصل مع أكاديمية براعم المستقبل للاستفسار عن البرامج وتقديم طلب التسجيل.",en:"Contact Future Buds Academy to inquire about educational programs and registration."},
  register:{ar:"قدّم طلب التسجيل في أكاديمية براعم المستقبل.",en:"Submit a registration request to Future Buds Academy."},
  privacy:{ar:"اطّلع على سياسة الخصوصية وطريقة التعامل مع البيانات في أكاديمية براعم المستقبل.",en:"Read Future Buds Academy's privacy notice and approach to handling information."},
};
export const compactDescription=(value:string)=>Array.from(value.replace(/\s+/g," ").trim()).slice(0,160).join("");
function shared(locale:Locale,title:string,description:string,canonical:string|null,index:boolean){
  const base=publicRelease().origin;
  const image=base?base+"/brand/social-preview.jpg":null;
  const images=image?[{url:image,width:1200,height:630,alt:names[locale]}]:[];
  return {
    title,description,robots:{index,follow:index},
    openGraph:{type:"website" as const,title,description,siteName:names[locale],locale:locale==="ar"?"ar_AE":"en_US",alternateLocale:locale==="ar"?["en_US"]:["ar_AE"],...(canonical?{url:canonical}:{}),images},
    twitter:{card:"summary_large_image" as const,title,description,...(image?{images:[image]}:{})},
  };
}
export function pageMetadata(locale:Locale,section:Section|"home",title:string,description:string|null=null,variant=false):Metadata {
  const {origin:base,indexing}=publicRelease();
  const index=indexing&&section!=="register"&&!variant;
  const canonical=base?base+path(locale,section):null;
  const desc=compactDescription(description?.trim()||descriptions[section][locale]);
  return {...shared(locale,title,desc,canonical,index),...(canonical&&base?{alternates:{canonical,languages:{ar:base+path("ar",section),en:base+path("en",section),"x-default":base+path("ar",section)}}}:{})};
}
export function courseMetadata(locale:Locale,course:{title:string;description:string|null;slug:string;alternateSlugs:Record<string,string>}):Metadata {
  const {origin:base,indexing}=publicRelease();
  const languages:Record<string,string>={};
  if(base)for(const l of ["ar","en"] as const){const slug=course.alternateSlugs[l];if(slug&&safeSlug(slug))languages[l]=base+coursePath(l,slug);}
  if(languages.ar)languages["x-default"]=languages.ar;
  const canonical=base?base+coursePath(locale,course.slug):null;
  const title=course.title+" | "+names[locale];
  const desc=compactDescription(course.description?.trim()||text(locale,"تعرّف على "+course.title+" لدى أكاديمية براعم المستقبل، واستعرض تفاصيل الكورس وطرق التسجيل.","Explore "+course.title+" at Future Buds Academy, including course details and registration."));
  return {...shared(locale,title,desc,canonical,indexing),...(canonical?{alternates:{canonical,languages}}:{})};
}
