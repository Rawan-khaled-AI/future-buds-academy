import type {Metadata} from "next";
import {pageMetadata} from "@/server/public/metadata";
import {notFound} from "next/navigation";
import {blocksData,courseList,teachersData,reviewsData,policyData,taxonomyData,courseData,shellData} from "@/server/public/read";
import {isLocale,isSection,path,title,text,pageNumber,single,safeWhatsApp,type Search} from "@/lib/public/model";
import {Blocks,CourseList,Empty,Media,Pagination} from "@/components/public/primitives";
import {AboutPreview,Values,getBlock} from "@/components/public/home/sections";
import {CourseFilters} from "@/components/public/course-filters";
import {RequestLink} from "@/components/public/forms/request-modal";
import {SocialLinks} from "@/components/public/layout/social-links";
import {InquiryForm,RegistrationForm} from "@/components/public/request-forms";

type Props={params:Promise<{locale:string;section:string}>;searchParams:Promise<Search>};
export async function generateMetadata({params,searchParams}:Props):Promise<Metadata>{
  const {locale,section}=await params;if(!isLocale(locale)||!isSection(section))notFound();
  const search=await searchParams;
  const variant=["q","stageId","gradeId","subjectId","age","ageGroup","page","inquiry"].some(k=>search[k]!==undefined);
  return pageMetadata(locale,section,title(locale,section)+" | "+text(locale,"أكاديمية براعم المستقبل","Future Buds Academy"),null,variant);
}
async function SectionContent({params,searchParams}:Props){
  const {locale,section}=await params;if(!isLocale(locale)||!isSection(section))notFound();
  const search=await searchParams;
  const heading=<h1>{title(locale,section)}</h1>;
  if(section==="register"){
    const selected=single(search.course);
    const [taxonomy,policy,course]=await Promise.all([taxonomyData(locale),policyData(locale),selected?courseData(locale,selected):null]);
    if(search.course!==undefined&&!course)return <>{heading}<p role="status">{text(locale,"الكورس المحدد غير متاح. اختاري كورسًا آخر أو سجلي طلبًا عامًا.","The selected course is unavailable. Choose another course or submit a general request.")}</p><a href={path(locale,"courses")}>{title(locale,"courses")}</a>{" · "}<a href={path(locale,"register")}>{title(locale,"register")}</a></>;
    return <>{heading}<RegistrationForm locale={locale} taxonomy={taxonomy} course={course} initialPolicy={policy}/></>;
  }
  if(section==="privacy"){
    const policy=await policyData(locale);
    return <>{heading}{policy?<p className="fp-copy">{policy.policyText}</p>:<Empty locale={locale}/>}</>;
  }
  const blocks=await blocksData(locale,section);
  const intro=<>{heading}<Blocks items={blocks}/></>;
  if(section==="about")return <>{heading}<AboutPreview locale={locale} block={getBlock(blocks,"intro")} showLink={false}/><Values locale={locale} blocks={blocks}/><Blocks items={blocks.filter(b=>!["intro","vision","mission","goals"].includes(b.blockKey))}/>{!blocks.length&&<Empty locale={locale}/>}</>;
  if(section==="courses"){
    const {taxonomy,filters,items,total}=await courseList(locale,search);
    const {page,limit,...filter}=filters;
    return <>{intro}<CourseFilters locale={locale} taxonomy={taxonomy} filters={filters}/>{items.length?<CourseList locale={locale} items={items}/>:<Empty locale={locale}/>}<Pagination locale={locale} base={path(locale,section)} page={page} limit={limit} total={total} filter={filter}/></>;
  }
  const page=pageNumber(search.page);
  if(section==="teachers"){
    const {items,total}=await teachersData(locale,page);
    return <>{intro}{items.length?<ul className="fp-list">{items.map(t=><li key={t.id}><article><Media image={t.image}/><h2>{t.name}</h2>{[t.specialization,t.bio,t.qualifications,t.experience].map((v,i)=>v&&<p key={i} className="fp-copy">{v}</p>)}</article></li>)}</ul>:<Empty locale={locale}/>}<Pagination locale={locale} base={path(locale,section)} page={page} limit={12} total={total}/></>;
  }
  if(section==="reviews"){
    const {items,total}=await reviewsData(locale,page);
    return <>{intro}{items.length?<ul className="fp-list">{items.map(r=><li key={r.id}><figure className="review-content"><Media image={r.image}/><blockquote className="fp-copy">{r.text}</blockquote>{r.firstName&&<figcaption>{r.firstName}</figcaption>}</figure></li>)}</ul>:<Empty locale={locale}/>}<Pagination locale={locale} base={path(locale,section)} page={page} limit={12} total={total}/></>;
  }
  const [{contact,socials,url},policy]=await Promise.all([shellData(locale),policyData(locale)]);
  const whatsapp=safeWhatsApp(url);
  return <>{intro}<section className="contact-details"><h2>{text(locale,"بيانات التواصل","Contact details")}</h2>
    <SocialLinks locale={locale} contact={contact} socials={socials} whatsapp={whatsapp}/>
    {!contact?.phone&&!contact?.email&&!whatsapp&&!socials.length&&<Empty locale={locale}/>}
    <RequestLink locale={locale} kind="inquiry">{text(locale,"أرسل استفسارك","Send an inquiry")}</RequestLink>
  </section>{single(search.inquiry)==="1"&&<section id="inquiry"><InquiryForm locale={locale} initialPolicy={policy}/></section>}</>;
}
export default async function SectionPage(props:Props){return <div className="page-shell"><SectionContent {...props}/></div>;}
