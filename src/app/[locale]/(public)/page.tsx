import type {Metadata} from "next";
import Link from "next/link";
import {organizationData,safeJsonLd} from "@/server/public/structured-data";
import {pageMetadata} from "@/server/public/metadata";
import {notFound} from "next/navigation";
import {blocksData,homeCourses,teachersData,reviewsData,taxonomyData,shellData} from "@/server/public/read";
import {isLocale,path,safeWhatsApp,text,title} from "@/lib/public/model";
import {Blocks,CourseList,Media} from "@/components/public/primitives";
import {LogoIntro,Reveal} from "@/components/motion/scene";
import {AboutPreview,ContactCTA,Hero,StageCards,Values,getBlock,Art} from "@/components/public/home/sections";
import {StageTicker} from "@/components/public/home/stages";
import {ReviewCarousel} from "@/components/public/home/review-carousel";

export async function generateMetadata({params}:{params:Promise<{locale:string}>}):Promise<Metadata>{
  const {locale}=await params;if(!isLocale(locale))notFound();
  return pageMetadata(locale,"home",text(locale,"أكاديمية براعم المستقبل | تعليم عن بُعد","Future Buds Academy | Online Education"),text(locale,"تأسيس ومتابعة لجميع المراحل، من رياض الأطفال حتى الجامعة.","Online learning support from kindergarten to university."));
}
export default async function Home({params}:{params:Promise<{locale:string}>}){
  const {locale}=await params;if(!isLocale(locale))notFound();
  const [blocks,about,courses,teachers,reviews,taxonomy,{contact,socials,url}]=await Promise.all([blocksData(locale,"home"),blocksData(locale,"about"),homeCourses(locale),teachersData(locale),reviewsData(locale),taxonomyData(locale),shellData(locale)]);
  const whatsapp=safeWhatsApp(url);
  const structured=organizationData(locale,contact?.name,socials);
  return <>{structured&&<script type="application/ld+json" dangerouslySetInnerHTML={{__html:safeJsonLd(structured)}}/>}<LogoIntro locale={locale}/><Hero locale={locale} hero={getBlock(blocks,"hero")} name={contact?.name||text(locale,"أكاديمية براعم المستقبل","Future Buds Academy")} whatsapp={whatsapp}/>
    <StageTicker locale={locale} stages={taxonomy.stages}/><AboutPreview locale={locale} block={getBlock(blocks,"intro")??getBlock(about,"intro")}/><Values locale={locale} blocks={about}/>
    {blocks.some(b=>b.blockKey==="services"||b.blockKey==="features")&&<section className="shell section extra-blocks"><Blocks items={blocks.filter(b=>b.blockKey==="services"||b.blockKey==="features")}/></section>}
    <StageCards locale={locale} stages={taxonomy.stages}/>
    {courses.items.length>0&&<section className="section catalog"><div className="shell"><div className="section-heading"><h2>{text(locale,"اكتشف الكورسات","Explore courses")}</h2><Link className="inline-link" href={path(locale,"courses")}>{text(locale,"كل الكورسات","All courses")}</Link></div><CourseList locale={locale} items={courses.items}/></div></section>}
    {teachers.items.length>0&&<section className="section shell teachers"><Reveal direction="start"><Art file="mentorship.webp" className="teacher-art"/></Reveal><div><h2>{text(locale,"فريق المعلمين","Our teachers")}</h2><div className="teacher-profiles">{teachers.items.slice(0,3).map(t=><Reveal className="teacher-profile" key={t.id}><Media image={t.image}/><div><h3>{t.name}</h3>{t.specialization&&<p>{t.specialization}</p>}</div></Reveal>)}</div><Link className="inline-link" href={path(locale,"teachers")}>{title(locale,"teachers")}</Link></div></section>}
    {reviews.items.length>0&&<section className="section reviews"><div className="shell"><h2>{title(locale,"reviews")}</h2><Reveal className="review-layout"><Art file="window.webp" className="review-photo"/><ReviewCarousel locale={locale} items={reviews.items.slice(0,3)}/></Reveal></div></section>}
    <ContactCTA locale={locale} contact={contact} socials={socials} whatsapp={whatsapp}/>
  </>;
}
