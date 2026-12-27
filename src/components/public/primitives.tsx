import Image from "next/image";
import type {Locale,PublicImage,Course} from "@/lib/public/model";
import {coursePath,path,queryString,registrationPath,safeMedia,text} from "@/lib/public/model";

export function Media({image}:{image:PublicImage|null|undefined}) {
  if(!image||!safeMedia(image.url)||!image.alt||image.width<1||image.height<1)return null;
  return <Image src={image.url} width={image.width} height={image.height} alt={image.alt} unoptimized className="fp-image"/>;
}
export function Empty({locale}:{locale:Locale}) {
  return <p role="status">{text(locale,"لا يوجد محتوى متاح حاليًا.","No content is currently available.")}</p>;
}
export function Blocks({items}:{items:{blockKey:string;heading:string|null;text:string|null;images:PublicImage[]}[]}) {
  return <>{items.map(b=><section key={b.blockKey}>{b.heading&&<h2>{b.heading}</h2>}{b.text&&<p className="fp-copy">{b.text}</p>}{b.images.map((image,i)=><Media key={i} image={image}/>)}</section>)}</>;
}
export function CourseList({locale,items}:{locale:Locale;items:Course[]}) {
  return <ul className="fp-list">{items.map(c=><li key={c.id}><article><Media image={c.image}/><h2><a href={coursePath(locale,c.slug)}>{c.title}</a></h2>{c.description&&<p className="fp-copy">{c.description}</p>}<p>{c.subjects.map(s=>s.name).join(" · ")}</p><p>{c.stages.map(s=>s.name).join(" · ")}</p>{c.price&&<p>{c.price.amount} {c.price.currency}</p>}<a href={registrationPath(locale,c)}>{text(locale,"طلب تسجيل","Request registration")}</a></article></li>)}</ul>;
}
export function Pagination({locale,base,page,total,limit,filter={}}:{locale:Locale;base:string;page:number;total:number;limit:number;filter?:Record<string,string|number|undefined>}) {
  const last=Math.min(1000,Math.max(1,Math.ceil(total/limit)));
  const href=(p:number)=>base+"?"+queryString({...filter,page:p});
  if(last===1&&page===1)return null;
  return <nav aria-label={text(locale,"صفحات النتائج","Result pages")} className="fp-row">{page>1&&<a href={href(page-1)}>{text(locale,"السابق","Previous")}</a>}<span>{page} / {last}</span>{page<last&&<a href={href(page+1)}>{text(locale,"التالي","Next")}</a>}{page>last&&<a href={href(1)}>{text(locale,"الصفحة الأولى","First page")}</a>}</nav>;
}
export function PrivacyLink({locale}:{locale:Locale}) {return <a href={path(locale,"privacy")}>{text(locale,"سياسة الخصوصية","Privacy policy")}</a>;}
