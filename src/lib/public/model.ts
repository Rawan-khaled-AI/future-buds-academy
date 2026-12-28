import {isCatalogueAgeBand} from "./age-bands";
export type Locale = "ar" | "en";
export type Search = Record<string, string | string[] | undefined>;
export type Label = {id:string;name:string};
export type Stage = Label & {code?:string;grades:Label[]};
export type Taxonomy = {stages:Stage[];subjects:Label[]};
export type PublicImage = {url:string;width:number;height:number;alt:string};
export type Policy = {version:string;locale:string;policyText:string;guardianConsentText:string;adultConsentText:string|null};
export type Course = {id:string;slug:string;title:string;description:string|null;duration:string|null;schedule:string|null;studyMode:string|null;ageMin:number|null;ageMax:number|null;image:PublicImage|null;alternateSlugs:Record<string,string>;price?:{amount:string;currency:string};subjects:Label[];stages:Stage[];teachers:(Label & {specialization:string|null})[]};
export const text = (locale:Locale, ar:string, en:string) => locale==="ar"?ar:en;
export const sections = ["about","courses","teachers","reviews","contact","register","privacy"] as const;
export type Section = typeof sections[number];
export const isLocale = (v:string):v is Locale => v==="ar"||v==="en";
export const isSection = (v:string):v is Section => (sections as readonly string[]).includes(v);
export const titles:Record<Section|"home",[string,string]> = {
  home:["الرئيسية","Home"],about:["عن الأكاديمية","About"],courses:["الكورسات","Courses"],teachers:["المدرسون","Teachers"],
  reviews:["آراء الطلاب وأولياء الأمور","Reviews"],contact:["تواصل معنا","Contact"],register:["طلب تسجيل","Registration request"],privacy:["سياسة الخصوصية","Privacy policy"],
};
export const title = (locale:Locale,section:Section|"home") => titles[section][locale==="ar"?0:1];
export function path(locale:Locale,section:Section|"home"="home") {return "/"+locale+(section==="home"?"":"/"+section);}
export function single(value:Search[string]) {return typeof value==="string"?value:"";}
export function safeSlug(value:string) {return value.length<=160&&/^[\p{L}\p{N}\p{M}]+(?:-[\p{L}\p{N}\p{M}]+)*$/u.test(value);}
export function coursePath(locale:Locale,slug:string) {return path(locale,"courses")+"/"+encodeURIComponent(slug);}
export function registrationPath(locale:Locale,course?:Course) {return path(locale,"register")+(course?"?course="+encodeURIComponent(course.slug):"");}
export function safeWhatsApp(value:string|null) {
  if(!value) return null;
  try {const u=new URL(value);return u.origin==="https://wa.me"&&/^\/[1-9]\d{7,14}$/.test(u.pathname)&&!u.username&&!u.password&&!u.hash?u.href:null;} catch {return null;}
}
export function safeMedia(value:string) {return /^\/api\/media\/[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(value);}
export function phone(value:string) {return value.trim().replace(/[٠-٩۰-۹]/g,c=>String(c.charCodeAt(0)-(c.charCodeAt(0)>=1776?1776:1632))).replace(/[\s()-]/g,"");}
export function validPhone(value:string) {return /^\+[1-9]\d{7,14}$/.test(value);}
export function eligibleGrades(stage:Stage,course?:Course|null) {
  const selected=course?.stages.find(s=>s.id===stage.id);
  if(!course) return stage.grades;
  if(!selected) return [];
  return selected.grades.length?stage.grades.filter(g=>selected.grades.some(c=>c.id===g.id)):stage.grades;
}
export function matchesAge(age:number,course?:Course|null) {
  return Number.isInteger(age)&&age>=4&&age<=120&&(!course||((course.ageMin===null||age>=course.ageMin)&&(course.ageMax===null||age<=course.ageMax)));
}
export function pageNumber(value:Search[string]) {
  const v=single(value);return /^\d{1,4}$/.test(v)?Math.min(1000,Math.max(1,Number(v))):1;
}
export function filterQuery(search:Search,taxonomy:Taxonomy) {
  const stageId=taxonomy.stages.find(s=>s.id===single(search.stageId))?.id;
  const gradeId=taxonomy.stages.find(s=>s.id===stageId)?.grades.find(g=>g.id===single(search.gradeId))?.id;
  const subjectId=taxonomy.subjects.find(s=>s.id===single(search.subjectId))?.id;
  const ageString=single(search.age);
  const age=/^\d{1,3}$/.test(ageString)&&matchesAge(Number(ageString))?Number(ageString):undefined;
  const group=single(search.ageGroup);
  const ageGroup=age===undefined&&isCatalogueAgeBand(group)?group:undefined;
  return {q:single(search.q).trim().slice(0,100),stageId,gradeId,subjectId,age,...(ageGroup?{ageGroup}:{}),page:pageNumber(search.page),limit:12};
}
export function queryString(query:Record<string,string|number|undefined>) {
  const values=new URLSearchParams();
  for(const [key,value] of Object.entries(query)) if(value!==undefined&&value!=="") values.set(key,String(value));
  return values.toString();
}
