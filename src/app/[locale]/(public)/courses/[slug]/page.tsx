import type {Metadata} from "next";
import {courseMetadata} from "@/server/public/metadata";
import {notFound} from "next/navigation";
import {courseData} from "@/server/public/read";
import {coursePath,isLocale,path,text} from "@/lib/public/model";
import {RequestLink} from "@/components/public/forms/request-modal";
import {Media} from "@/components/public/primitives";
type Props={params:Promise<{locale:string;slug:string}>};
export async function generateMetadata({params}:Props):Promise<Metadata>{
  const {locale,slug}=await params;if(!isLocale(locale))notFound();
  const course=await courseData(locale,slug);if(!course)notFound();
  return courseMetadata(locale,course);
}
export default async function CourseDetail({params}:Props){
  const {locale,slug}=await params;if(!isLocale(locale))notFound();
  const course=await courseData(locale,slug);if(!course)notFound();
  const other=locale==="ar"?"en":"ar";
  return <article className="page-shell"><a href={path(locale,"courses")}>{text(locale,"كل الكورسات","All courses")}</a><h1>{course.title}</h1><Media image={course.image}/>
    {course.description&&<p className="fp-copy">{course.description}</p>}
    <dl>{[[text(locale,"المواد","Subjects"),course.subjects.map(s=>s.name).join(" · ")],[text(locale,"المراحل والصفوف","Stages and grades"),course.stages.map(s=>s.name+(s.grades.length?" — "+s.grades.map(g=>g.name).join("، "):"")).join(" · ")],[text(locale,"المدة","Duration"),course.duration],[text(locale,"المواعيد","Schedule"),course.schedule],[text(locale,"طريقة الدراسة","Study mode"),course.studyMode],[text(locale,"السعر","Price"),course.price?course.price.amount+" "+course.price.currency:null]].map(([label,value])=>value&&<div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    {(course.ageMin!==null||course.ageMax!==null)&&<p>{text(locale,"العمر: ","Age: ")}{course.ageMin??4} – {course.ageMax??120}</p>}
    {course.teachers.length>0&&<section><h2>{text(locale,"المدرسون","Teachers")}</h2><ul>{course.teachers.map(t=><li key={t.id}>{t.name}{t.specialization&&" — "+t.specialization}</li>)}</ul></section>}
    <div className="fp-row"><RequestLink locale={locale} course={course}>{text(locale,"اطلب التسجيل في الكورس","Request registration for this course")}</RequestLink>{course.alternateSlugs[other]&&<a lang={other} href={coursePath(other,course.alternateSlugs[other])}>{other==="ar"?"العربية":"English"}</a>}</div>
  </article>;
}
