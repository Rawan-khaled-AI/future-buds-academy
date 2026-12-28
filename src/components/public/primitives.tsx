import Image from "next/image";
import Link from "next/link";
import {RequestLink} from "./forms/request-modal";
import {Reveal} from "@/components/motion/scene";
import type {Locale,PublicImage,Course} from "@/lib/public/model";
import {coursePath,path,queryString,safeMedia,text} from "@/lib/public/model";

export function Media({image,priority=false}:{image:PublicImage|null|undefined;priority?:boolean}) {
  if(!image||!safeMedia(image.url)||!image.alt||image.width<1||image.height<1)return null;
  return <Image src={image.url} width={image.width} height={image.height} alt={image.alt} unoptimized preload={priority} fetchPriority={priority?"high":undefined} className="fp-image"/>;
}
export function Empty({locale}:{locale:Locale}) {
  return <p role="status">{text(locale,"لا يوجد محتوى متاح حاليًا.","No content is currently available.")}</p>;
}
export function Blocks({items}:{items:{blockKey:string;heading:string|null;text:string|null;images:PublicImage[]}[]}) {
  return <>{items.map(b=><section className="content-block" key={b.blockKey}>{b.heading&&<h2>{b.heading}</h2>}{b.text&&<p className="fp-copy">{b.text}</p>}{b.images.map((image,i)=><Media key={i} image={image}/>)}</section>)}</>;
}
export function CourseList({locale,items}:{locale:Locale;items:Course[]}) {
  return <ul className="fp-list catalog-grid">{items.map((c,i)=><li key={c.id}><Reveal direction={i%2===0?"start":"end"} className="catalog-card"><Media image={c.image}/><div className="catalog-copy"><h3><Link href={coursePath(locale,c.slug)}>{c.title}</Link></h3>{c.description&&<p className="fp-copy">{c.description}</p>}<div className="catalog-meta">{c.subjects.filter(s=>!c.title.toLocaleLowerCase(locale).includes(s.name.toLocaleLowerCase(locale))).map(s=><span key={"subject-"+s.id}>{s.name}</span>)}{c.stages.map(s=><span key={"stage-"+s.id}>{s.name}</span>)}</div>{c.price&&<p>{c.price.amount} {c.price.currency}</p>}<RequestLink locale={locale} course={c}>{text(locale,"اطلب التسجيل","Request registration")}</RequestLink></div></Reveal></li>)}</ul>;
}
export function Pagination({locale,base,page,total,limit,filter={}}:{locale:Locale;base:string;page:number;total:number;limit:number;filter?:Record<string,string|number|undefined>}) {
  const last=Math.min(1000,Math.max(1,Math.ceil(total/limit)));
  const href=(p:number)=>base+"?"+queryString({...filter,page:p});
  if(last===1&&page===1)return null;
  return <nav aria-label={text(locale,"صفحات النتائج","Result pages")} className="fp-row">{page>1&&<a href={href(page-1)}>{text(locale,"السابق","Previous")}</a>}<span>{page} / {last}</span>{page<last&&<a href={href(page+1)}>{text(locale,"التالي","Next")}</a>}{page>last&&<a href={href(1)}>{text(locale,"الصفحة الأولى","First page")}</a>}</nav>;
}
export function PrivacyLink({locale}:{locale:Locale}) {return <a href={path(locale,"privacy")}>{text(locale,"سياسة الخصوصية","Privacy policy")}</a>;}
