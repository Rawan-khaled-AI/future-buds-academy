"use client";
import {catalogueAgeBands} from "@/lib/public/age-bands";
import {useState} from "react";
import {path,text,type Locale,type Taxonomy,type filterQuery} from "@/lib/public/model";

export function CourseFilters({locale,taxonomy,filters}:{locale:Locale;taxonomy:Taxonomy;filters:ReturnType<typeof filterQuery>}) {
  const [stage,setStage]=useState(filters.stageId??"");
  const [grade,setGrade]=useState(filters.gradeId??"");
  const grades=taxonomy.stages.find(s=>s.id===stage)?.grades??[];
  return <form action={path(locale,"courses")} method="get" className="fp-form catalog-controls">
    <label>{text(locale,"بحث عن كورس","Search courses")}<input name="q" maxLength={100} defaultValue={filters.q}/></label>
    <label>{text(locale,"المادة","Subject")}<select name="subjectId" defaultValue={filters.subjectId??""}><option value="">{text(locale,"الكل","All")}</option>{taxonomy.subjects.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
    <label>{text(locale,"المرحلة","Stage")}<select name="stageId" value={stage} onChange={e=>{setStage(e.target.value);setGrade("");}}><option value="">{text(locale,"الكل","All")}</option>{taxonomy.stages.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
    {grades.length>0&&<label>{text(locale,"الصف","Grade")}<select name="gradeId" value={grade} onChange={e=>setGrade(e.target.value)}><option value="">{text(locale,"الكل","All")}</option>{grades.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>}
    <label>{text(locale,"الفئة العمرية","Age group")}<select name="ageGroup" defaultValue={filters.ageGroup??""}><option value="">{text(locale,"كل الفئات","All age groups")}</option>{catalogueAgeBands.map(b=><option key={b} value={b}>{b==="18+"?text(locale,"18 سنة فأكثر","18 years and above"):b+text(locale," سنة"," years")}</option>)}</select></label>
    <div className="fp-row"><button type="submit">{text(locale,"بحث","Search")}</button><a href={path(locale,"courses")}>{text(locale,"مسح الفلاتر","Clear filters")}</a></div>
  </form>;
}
