import type {ReactNode} from "react";
import type {Metadata} from "next";
import {notFound} from "next/navigation";
import {publicRelease} from "@/server/public/indexing";
import {shellData} from "@/server/public/read";
import {isLocale,path,safeWhatsApp,text,title} from "@/lib/public/model";
import {Media} from "@/components/public/primitives";
import {LanguageLinks} from "@/components/public/language-links";
import {ThemeSwitcher} from "@/components/shared/theme-switcher";
import "./public-integration.css";

export const runtime="nodejs";
export const dynamic="force-dynamic";
// Staging only: public routes must not be indexed before design/content approval.
export function generateMetadata():Metadata {const {indexing}=publicRelease();return {robots:{index:indexing,follow:indexing},referrer:"no-referrer"};}
export default async function PublicLayout({children,params}:{children:ReactNode;params:Promise<{locale:string}>}){
  const {locale}=await params;
  if(!isLocale(locale))notFound();
  const data=await shellData(locale).catch(()=>null);
  const {contact,socials,logo,url}=data??{contact:null,socials:[],logo:null,url:null};
  const whatsapp=safeWhatsApp(url);
  const links=["home","about","courses","teachers","reviews","contact","register"] as const;
  return <div className="fp-shell">
    <a href="#main-content" className="fp-skip">{text(locale,"انتقل للمحتوى","Skip to content")}</a>
    <header className="fp-header">
      <a href={path(locale)}>{logo?<Media image={logo}/>:contact?.name||text(locale,"أكاديمية براعم المستقبل","Future Buds Academy")}</a>
      <nav aria-label={text(locale,"التنقل الرئيسي","Main navigation")} className="fp-row">{links.map(s=><a key={s} href={path(locale,s)}>{title(locale,s)}</a>)}</nav>
      <div className="fp-row"><LanguageLinks locale={locale}/><ThemeSwitcher/>{whatsapp&&<a href={whatsapp} rel="noopener noreferrer" target="_blank">WhatsApp</a>}</div>
    </header>
    <main id="main-content" tabIndex={-1} className="fp-main">{children}</main>
    <footer className="fp-footer">
      <nav className="fp-row" aria-label={text(locale,"التواصل والخصوصية","Contact and privacy")}>
        {contact?.phone&&<a href={"tel:"+contact.phone} dir="ltr">{contact.phone}</a>}
        {contact?.email&&<a href={"mailto:"+contact.email}>{contact.email}</a>}
        {whatsapp&&<a href={whatsapp} rel="noopener noreferrer" target="_blank">WhatsApp</a>}
        {socials.map(s=><a key={s.platform} href={s.url} rel="noopener noreferrer" target="_blank">{s.platform}</a>)}
        <a href={path(locale,"privacy")}>{title(locale,"privacy")}</a>
      </nav>
    </footer>
  </div>;
}
