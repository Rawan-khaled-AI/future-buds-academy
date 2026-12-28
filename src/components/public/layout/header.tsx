"use client";
import {useRef,useState,type ReactNode} from "react";
import {usePathname} from "next/navigation";
import Link from "next/link";
import {isSection,path,text,title,type Locale} from "@/lib/public/model";
import {ThemeSwitcher} from "@/components/shared/theme-switcher";

export function Header({locale,brand}:{locale:Locale;brand:ReactNode}){
  const [open,setOpen]=useState(false);
  const menu=useRef<HTMLButtonElement>(null);
  const pathname=usePathname();
  const links=["home","about","courses","teachers","reviews","contact"] as const;
  const other=locale==="ar"?"en":"ar";
  const segment=pathname.split("/")[2]??"";
  const section=isSection(segment)?segment:"home";
  return <header className="header" id="top" onKeyDown={e=>{if(open&&e.key==="Escape"){setOpen(false);menu.current?.focus();}}}><div className="shell header-inner">
    <Link className="brand" href={path(locale)} aria-label={text(locale,"أكاديمية براعم المستقبل","Future Buds Academy")}>{brand}</Link>
    <nav id="public-nav" aria-label={text(locale,"التنقل الرئيسي","Main navigation")} className={open?"open":""}>{links.map(s=><Link key={s} href={path(locale,s)} aria-current={section===s?"page":undefined} onClick={()=>setOpen(false)}>{s==="reviews"?text(locale,"الآراء","Reviews"):title(locale,s)}</Link>)}</nav>
    <div className="header-actions"><Link className="text-button language" href={path(other,section)} lang={other} aria-label={text(locale,"English","العربية")}>{other==="en"?"EN":"ع"}</Link><ThemeSwitcher/><Link className="button primary admin-entry" href={"/"+locale+"/admin/login"} aria-label={text(locale,"تسجيل دخول الإدارة","Admin sign in")} title={text(locale,"تسجيل دخول الإدارة","Admin sign in")}><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="3.2"/><path d="M5 20v-2a7 7 0 0 1 14 0v2"/></svg><span>{text(locale,"دخول الإدارة","Admin login")}</span></Link><button ref={menu} className="icon-button menu" type="button" aria-label={text(locale,"القائمة","Menu")} aria-expanded={open} aria-controls="public-nav" onClick={()=>setOpen(x=>!x)}>{open?"×":"☰"}</button></div>
  </div></header>;
}
