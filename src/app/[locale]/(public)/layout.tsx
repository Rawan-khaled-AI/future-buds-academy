import type {ReactNode} from "react";
import type {Metadata} from "next";
import Link from "next/link";
import localFont from "next/font/local";
import {notFound} from "next/navigation";
import {publicRelease} from "@/server/public/indexing";
import {shellData} from "@/server/public/read";
import {isLocale,path,safeWhatsApp,text,title} from "@/lib/public/model";
import {Media} from "@/components/public/primitives";
import {Header} from "@/components/public/layout/header";
import {OfficialLogo} from "@/components/public/layout/official-logo";
import {FooterSocialLinks} from "@/components/public/layout/footer-social-links";
import {RequestModalProvider} from "@/components/public/forms/request-modal";
import {ReplayIntro} from "@/components/motion/scene";
import "./public-integration.css";

const academyFont=localFont({
  src:[
    {path:"../../../../public/brand/arabic-regular.woff2",weight:"400",style:"normal"},
    {path:"../../../../public/brand/arabic-bold.woff2",weight:"700 900",style:"normal"},
  ],
  variable:"--academy-font",display:"swap",preload:true,adjustFontFallback:false,
});
export const runtime="nodejs";
export const dynamic="force-dynamic";
export function generateMetadata():Metadata {const {indexing}=publicRelease();return {robots:{index:indexing,follow:indexing},referrer:"no-referrer"};}
export default async function PublicLayout({children,params}:{children:ReactNode;params:Promise<{locale:string}>}){
  const {locale}=await params;
  if(!isLocale(locale))notFound();
  const data=await shellData(locale).catch(()=>null);
  const {contact,socials,logo,url}=data??{contact:null,socials:[],logo:null,url:null};
  const whatsapp=safeWhatsApp(url);
  const brand=<div className="logo-crop">{logo?<div className="uploaded-brand"><Media image={logo}/></div>:<OfficialLogo label={text(locale,"براعم المستقبل","Future Buds Academy")}/>}</div>;
  const links=["about","courses","teachers","reviews","contact"] as const;
  return <div className={"fp-shell "+academyFont.variable}><RequestModalProvider locale={locale}>
    <a href="#main-content" className="fp-skip">{text(locale,"انتقل للمحتوى","Skip to content")}</a>
    <Header locale={locale} brand={brand}/>
    <main id="main-content" tabIndex={-1} className="fp-main">{children}</main>
    <footer className="footer"><div className="shell footer-main"><div className="footer-brand"><Link href={path(locale)} className="brand">{brand}</Link><p>{contact?.name||text(locale,"أكاديمية براعم المستقبل أون لاين","Future Buds Academy Online")}</p></div><nav className="footer-nav" aria-label={text(locale,"روابط الموقع","Site links")}>{links.map(s=><Link key={s} href={path(locale,s)}>{title(locale,s)}</Link>)}</nav><div className="footer-actions"><FooterSocialLinks locale={locale} contact={contact} socials={socials} whatsapp={whatsapp}/><Link href={path(locale,"privacy")}>{title(locale,"privacy")}</Link><ReplayIntro locale={locale}/></div></div><div className="shell footer-bottom"><p>{text(locale,"أكاديمية براعم المستقبل","Future Buds Academy")}</p></div></footer>
  </RequestModalProvider></div>;
}
