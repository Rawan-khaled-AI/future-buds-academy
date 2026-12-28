import Image from "next/image";
import Link from "next/link";
import {path,queryString,text,type Locale,type PublicImage,type Stage} from "@/lib/public/model";
import {Reveal,Parallax,Words} from "@/components/motion/scene";
import {Media} from "../primitives";
import {brandArtSrcSet} from "@/lib/public/brand-art";
import {LearningIcon} from "./learning-icon";
import {RequestLink} from "../forms/request-modal";
import {SocialLinks,type ContactLinks} from "../layout/social-links";
export type ContentBlock={blockKey:string;heading:string|null;text:string|null;images:PublicImage[]};
export const getBlock=(blocks:ContentBlock[],key:string)=>blocks.find(b=>b.blockKey===key);
const brandImages:Record<string,string>={foundation:"foundation.webp",early:"foundation.webp",primary:"boy.webp",middle:"girl.webp",secondary:"teen.webp",university:"university.webp"};
export function Art({image,file,className="",priority=false}:{image?:PublicImage|null;file:string;className?:string;priority?:boolean}){
  const srcSet=brandArtSrcSet(file);
  const sizes=className==="program-image"?"(max-width: 480px) 85vw, (max-width: 850px) 45vw, 40vw":"(max-width: 850px) 90vw, (max-width: 1450px) 45vw, 660px";
  return <div className={"art "+className}>{image?<Media image={image} priority={priority}/>:<picture>{srcSet&&<source type="image/webp" srcSet={srcSet} sizes={sizes}/>}<Image src={"/brand/"+file} alt="" fill sizes={sizes} unoptimized loading={priority?"eager":"lazy"} fetchPriority={priority?"high":undefined}/></picture>}</div>;
}
export function Gear({className=""}:{className?:string}){return <div aria-hidden="true" className={"gear "+className}><div/></div>;}
export function Hero({locale,hero,name,whatsapp}:{locale:Locale;hero?:ContentBlock;name:string;whatsapp:string|null}){
  const heading=hero?.heading||name;
  const words=heading.split(/\s+/),mid=Math.ceil(words.length/2);
  const first=words.slice(0,mid).join(" "),second=words.slice(mid).join(" ");
  return <section className="hero"><div className="orbit-decoration"/><div className="shell hero-grid"><div className="hero-copy"><Gear className="hero-copy-gear"/>
    <h1>{first&&<span><Words value={first} quick/></span>}{second&&<span className="accent-line"><Words value={second} delay={Math.min(mid*45,315)} quick/></span>}</h1>
    {/* Keep the measured LCP paragraph readable on its initial paint. The headline still animates. */}
    {hero?.text&&<p className="hero-desc">{hero.text}</p>}
    <div className="hero-ctas"><RequestLink locale={locale}>{text(locale,"احجز حصتك التجريبية","Request a trial lesson")}</RequestLink><Link className="button outline" href={path(locale,"courses")}>{text(locale,"اكتشف برامجنا","Explore our programs")}</Link><SocialLinks locale={locale} whatsapp={whatsapp} onlyWhatsApp/></div>
    <p className="hero-meta">{text(locale,"تعليم مباشر عن بُعد","Live online education")}</p>
  </div><div className="hero-visual"><Gear className="visual-gear"/><Parallax><Art className="photo-wrap" image={hero?.images[0]} file="hero.webp" priority/><div className="image-shade"/></Parallax><div className="float-card floating-a"><span className="float-icon" aria-hidden="true">✦</span><div><strong>{text(locale,"تأسيس ومتابعة","Foundation & support")}</strong><small>{text(locale,"من البيت","From home")}</small></div></div><div className="float-card floating-b"><span className="float-icon navy-icon" aria-hidden="true">Aa</span><div><strong>{text(locale,"رحلة تعليمية متكاملة","A complete learning journey")}</strong><small>{text(locale,"من التأسيس للجامعة","From foundation to university")}</small></div></div><div className="dot-grid"/></div></div></section>;
}
export function AboutPreview({locale,block,showLink=true}:{locale:Locale;block?:ContentBlock;showLink?:boolean}){
  if(!block)return null;
  return <section className="section shell about"><Reveal direction="start"><Art image={block.images[0]} file="secondary.webp" className="about-photo"/></Reveal><Reveal direction="end" className="about-copy"><span className="eyebrow">{text(locale,"عن براعم المستقبل","About Future Buds")}</span>{block.heading&&<h2><Words value={block.heading}/></h2>}{block.text&&<p className="fp-copy"><Words value={block.text} delay={250}/></p>}{showLink&&<Link className="inline-link" href={path(locale,"about")}>{text(locale,"تعرّف على الأكاديمية","About the academy")}</Link>}</Reveal></section>;
}
export function Values({locale,blocks}:{locale:Locale;blocks:ContentBlock[]}){
  const values=["vision","mission","goals"].flatMap(k=>{const b=getBlock(blocks,k);return b?[b]:[]});
  if(!values.length)return null;
  return <section className="values-band" aria-label={text(locale,"الرؤية والرسالة والأهداف","Vision, mission and goals")}><div className="shell values-grid">{values.map((b,i)=><Reveal className="value-card" key={b.blockKey} direction={i%2===0?"start":"end"}><article><span className="value-mark" aria-hidden="true"><LearningIcon kind={b.blockKey}/></span>{b.heading&&<h3><Words value={b.heading}/></h3>}{b.text&&(b.blockKey==="goals"&&b.text.includes("\n")?<ul className="value-goals">{b.text.split(/\r?\n/).filter(line=>line.trim()).map((line,index)=><li key={index}>{line}</li>)}</ul>:<p className="fp-copy">{b.text}</p>)}{b.images.map(im=><Media key={im.url} image={im}/>)}</article></Reveal>)}</div></section>;
}
export function StageCards({locale,stages}:{locale:Locale;stages:Stage[]}){
  if(!stages.length)return null;
  return <section className="section programs" id="programs"><div className="shell"><div className="section-heading"><div><span className="eyebrow">{text(locale,"البرامج التعليمية","Educational programs")}</span><h2>{text(locale,"اختر المرحلة الدراسية","Find your educational stage")}</h2></div></div><div className="program-grid">{stages.map((stage,i)=>{
    const file=stage.code?brandImages[stage.code]:undefined;
    return <Reveal key={stage.id} className="program-card" direction={i%2===0?"start":"end"}>{file&&<Art file={file} className="program-image"/>}<div className="program-content"><span className="program-mark" aria-hidden="true"><LearningIcon kind={stage.code??"primary"}/></span><h3>{stage.name}</h3>{stage.grades.length>0&&<p>{stage.grades.map(g=>g.name).join(" · ")}</p>}<Link className="course-button" href={path(locale,"courses")+"?"+queryString({stageId:stage.id})}>{text(locale,"استكشف الكورسات","Explore courses")}<span className="program-arrow" aria-hidden="true">{locale==="ar"?"←":"→"}</span></Link></div></Reveal>;
  })}</div></div></section>;
}
export function ContactCTA({locale,contact,socials,whatsapp}:{locale:Locale;contact:ContactLinks|null;socials:{platform:string;url:string}[];whatsapp:string|null}){
  return <section className="contact-section"><div className="shell contact-inner"><Gear className="contact-gear"/><div><h2>{text(locale,"ابدأ رحلتك التعليمية","Start your learning journey")}</h2><p>{text(locale,"قدّم طلب تسجيل أو استفسر عن البرنامج اللي يناسبك.","Request registration or ask about the right program for you.")}</p></div><div className="contact-ctas"><RequestLink locale={locale}>{text(locale,"سجّل الآن","Register now")}</RequestLink><RequestLink locale={locale} className="button light-outline" kind="inquiry">{text(locale,"أرسل استفسارك","Send an inquiry")}</RequestLink><SocialLinks locale={locale} contact={contact} socials={socials} whatsapp={whatsapp}/></div></div></section>;
}
