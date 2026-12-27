import { z } from "zod";
import {stageSchema,gradeSchema,subjectSchema,courseSchema,teacherSchema,reviewSchema,pageSchema,contactSchema,socialSchema,type Resource} from "@/server/content/schemas";
import {obj,rows,str,translated,type Row} from "./api";
import {type Locale,t} from "./sections";
export type {Resource};
export type Field = {key:string;label:[string,string];kind?:"text"|"textarea"|"number"|"checkbox"|"select"|"multi"|"phone"|"email"|"url";max?:number;required?:boolean;fixed?:boolean;options?:[string,string][];lookup?:Resource};
const f=(key:string,ar:string,en:string,options:Partial<Field>={}):Field=>({key,label:[ar,en],...options});
const status:Field=f("status","حالة النشر","Publication",{kind:"select",options:[["DRAFT","DRAFT"],["PUBLISHED","PUBLISHED"],["ARCHIVED","ARCHIVED"]]});
const order=f("sortOrder","ترتيب الظهور","Sort order",{kind:"number"});
const basic=[f("code","رمز ثابت (إنجليزي)","Stable code (English)",{required:true,max:64,fixed:true}),f("nameAr","الاسم بالعربية","Arabic name",{required:true,max:120}),f("nameEn","الاسم بالإنجليزية","English name",{required:true,max:120}),f("active","مفعل","Active",{kind:"checkbox"})];
const translations=(fields:Field[])=>["ar","en"].flatMap(locale=>fields.map(field=>({...field,key:"translations."+locale+"."+field.key,label:[field.label[0]+(locale==="ar"?" (عربي)":" (إنجليزي)"),field.label[1]+(locale==="ar"?" (Arabic)":" (English)")] as [string,string]})));
const pages=["home","about","courses","teachers","reviews","contact"];
export const pageBlocks:Record<string,string[]>={home:["hero","intro","services","features"],about:["intro","vision","mission","goals","features"],courses:["intro"],teachers:["intro"],reviews:["intro"],contact:["intro"]};
export const fields:Record<Resource,Field[]>={
 stages:[...basic,order],grades:[...basic,f("stageId","المرحلة","Stage",{kind:"select",lookup:"stages",required:true,fixed:true}),order],subjects:basic,
 courses:[status,order,...translations([f("slug","رابط ثابت","Stable URL slug",{max:160,required:true,fixed:true}),f("title","العنوان","Title",{required:true,max:200}),f("description","الوصف","Description",{kind:"textarea",max:5000}),f("durationText","المدة (اختياري)","Duration (optional)",{max:250}),f("scheduleText","المواعيد (اختياري)","Schedule (optional)",{max:250}),f("studyModeText","طريقة الدراسة (اختياري)","Study mode (optional)",{max:250})]),
 f("price","السعر (اختياري)","Price (optional)"),f("currency","العملة (مثل EGP)","Currency (e.g. EGP)",{max:3}),f("showPrice","إظهار السعر","Show price",{kind:"checkbox"}),f("ageMin","أقل عمر","Minimum age",{kind:"number"}),f("ageMax","أكبر عمر","Maximum age",{kind:"number"}),
 f("stageIds","المراحل","Stages",{kind:"multi",lookup:"stages"}),f("gradeIds","الصفوف","Grades",{kind:"multi",lookup:"grades"}),f("subjectIds","المواد","Subjects",{kind:"multi",lookup:"subjects"}),f("teacherIds","المدرسون","Teachers",{kind:"multi",lookup:"teachers"})],
 teachers:[status,order,...translations([f("name","الاسم","Name",{max:180,required:true}),f("specialization","التخصص","Specialization",{max:250}),f("bio","النبذة","Biography",{kind:"textarea",max:5000}),f("qualifications","المؤهلات","Qualifications",{kind:"textarea",max:4000}),f("experienceText","الخبرة","Experience",{max:250})])],
 reviews:[status,order,f("approvedFirstName","الاسم الأول المعتمد","Approved first name",{max:100}),f("permissionConfirmed","تم الحصول على إذن النشر","Permission confirmed",{kind:"checkbox"}),...translations([f("text","التقييم","Review",{kind:"textarea",max:5000,required:true})])],
 pages:[f("pageKey","الصفحة","Page",{kind:"select",fixed:true,required:true,options:pages.map(p=>[p,p])}),f("blockKey","القسم","Block",{kind:"select",fixed:true,required:true}),f("enabled","إظهار القسم","Show section",{kind:"checkbox"}),order,...translations([f("heading","العنوان","Heading",{max:250}),f("text","المحتوى","Content",{kind:"textarea",max:8000})])],
 settings:[f("academyNameAr","اسم الأكاديمية عربي","Academy Arabic name",{required:true,max:180}),f("academyNameEn","اسم الأكاديمية إنجليزي","Academy English name",{required:true,max:180}),f("officialPhone","رقم الهاتف الرسمي","Official phone",{kind:"phone"}),f("whatsappPhone","رقم واتساب الرسمي","Official WhatsApp",{kind:"phone"}),f("email","البريد الإلكتروني","Email",{kind:"email"}),f("hours.ar","مواعيد التواصل عربي","Arabic office hours",{kind:"textarea",max:2000}),f("hours.en","مواعيد التواصل إنجليزي","English office hours",{kind:"textarea",max:2000})],
 socials:[f("platform","المنصة","Platform",{kind:"select",required:true,fixed:true,options:["facebook","instagram","tiktok","youtube","linkedin","telegram","x"].map(p=>[p,p])}),f("url","الرابط","URL",{kind:"url",required:true,max:1024}),f("enabled","إظهار الرابط","Show link",{kind:"checkbox"}),order],
};
const schemas:Record<Resource,z.ZodType>={stages:stageSchema,grades:gradeSchema,subjects:subjectSchema,courses:courseSchema,teachers:teacherSchema,reviews:reviewSchema,pages:pageSchema,settings:contactSchema,socials:socialSchema};
export type Value=string|boolean|string[];
export type Values=Record<string,Value>;
export function initialValues(resource:Resource,row:Row|null):Values{
  const source=resource==="settings"?obj(row?.value):row??{};
  const output:Values={};
  for(const field of fields[resource]){
    const key=field.key,parts=key.split(".");
    let raw:unknown=source[key];
    if(parts[0]==="translations")raw=translated(source,parts[1] as Locale)[parts[2]];
    else if(parts.length===2)raw=obj(source[parts[0]])[parts[1]];
    if(key==="subjectIds")raw=rows(source.subjects).map(v=>str(v.subjectId));
    if(key==="stageIds")raw=rows(source.stages).map(v=>str(v.stageId));
    if(key==="gradeIds")raw=rows(source.stages).flatMap(v=>rows(v.grades).map(g=>str(g.gradeId)));
    if(key==="teacherIds")raw=rows(source.teachers).map(v=>str(v.teacherId));
    if(field.kind==="multi")output[key]=Array.isArray(raw)?raw.filter((v):v is string=>typeof v==="string"):[];
    else if(field.kind==="checkbox")output[key]=typeof raw==="boolean"?raw:key==="active";
    else if(field.kind==="number")output[key]=raw===null||raw===undefined?(key==="sortOrder"?"0":""):str(raw);
    else output[key]=str(raw)||(key==="status"?"DRAFT":"");
  }
  return output;
}
export function buildPayload(resource:Resource,values:Values){
  const data:Row={};
  for(const field of fields[resource]){
    const key=field.key,v=values[key];
    let value:unknown=v;
    if(field.kind==="number")value=v===""?null:Number(v);
    else if(field.kind!=="checkbox"&&field.kind!=="multi"&&typeof v==="string")value=v.trim()||null;
    if(key==="currency"&&typeof value==="string")value=value.toUpperCase();
    const [a,b,c]=key.split(".");
    if(c){data[a]??={};const parent=data[a] as Row;parent[b]??={};(parent[b] as Row)[c]=value;}
    else if(b){data[a]??={};(data[a] as Row)[b]=value;}
    else data[a]=value;
  }
  return schemas[resource].safeParse(data);
}
export function optionLabel(key:string,value:string,locale:Locale){
  const labels:Record<string,[string,string]>={DRAFT:["مسودة","Draft"],PUBLISHED:["منشور","Published"],ARCHIVED:["مؤرشف","Archived"],home:["الرئيسية","Home"],about:["عن الأكاديمية","About"],courses:["الكورسات","Courses"],teachers:["المدرسون","Teachers"],reviews:["التقييمات","Reviews"],contact:["التواصل","Contact"],hero:["القسم الرئيسي","Hero"],intro:["المقدمة","Intro"],services:["الخدمات","Services"],features:["المميزات","Features"],vision:["الرؤية","Vision"],mission:["الرسالة","Mission"],goals:["الأهداف","Goals"]};
  const pair=labels[value];return key==="platform"||!pair?value:t(locale,...pair);
}
