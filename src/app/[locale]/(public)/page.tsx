import type {Metadata} from "next";
import {pageMetadata} from "@/server/public/metadata";
import {notFound} from "next/navigation";
import {blocksData,homeCourses,teachersData,reviewsData,shellData} from "@/server/public/read";
import {isLocale,path,text,title} from "@/lib/public/model";
import {Blocks,CourseList,Media} from "@/components/public/primitives";
export async function generateMetadata({params}:{params:Promise<{locale:string}>}):Promise<Metadata>{
  const {locale}=await params;if(!isLocale(locale))notFound();
  return pageMetadata(locale,"home",text(locale,"أكاديمية براعم المستقبل","Future Buds Academy"));
}
export default async function Home({params}:{params:Promise<{locale:string}>}){
  const {locale}=await params;if(!isLocale(locale))notFound();
  const [blocks,courses,teachers,reviews,{contact}]=await Promise.all([blocksData(locale,"home"),homeCourses(locale),teachersData(locale),reviewsData(locale),shellData(locale)]);
  return <><h1>{contact?.name||text(locale,"أكاديمية براعم المستقبل","Future Buds Academy")}</h1>
    <Blocks items={blocks}/>
    <nav className="fp-row"><a href={path(locale,"register")}>{title(locale,"register")}</a><a href={path(locale,"contact")}>{title(locale,"contact")}</a></nav>
    {courses.items.length>0&&<section><h2>{title(locale,"courses")}</h2><CourseList locale={locale} items={courses.items}/><a href={path(locale,"courses")}>{text(locale,"كل الكورسات","All courses")}</a></section>}
    {teachers.items.length>0&&<section><h2>{title(locale,"teachers")}</h2><ul className="fp-list">{teachers.items.slice(0,3).map(t=><li key={t.id}><Media image={t.image}/><p>{t.name}</p>{t.specialization&&<p>{t.specialization}</p>}</li>)}</ul><a href={path(locale,"teachers")}>{title(locale,"teachers")}</a></section>}
    {reviews.items.length>0&&<section><h2>{title(locale,"reviews")}</h2>{reviews.items.slice(0,3).map(r=><figure key={r.id}><blockquote className="fp-copy">{r.text}</blockquote>{r.firstName&&<figcaption>{r.firstName}</figcaption>}</figure>)}<a href={path(locale,"reviews")}>{title(locale,"reviews")}</a></section>}
  </>;
}
