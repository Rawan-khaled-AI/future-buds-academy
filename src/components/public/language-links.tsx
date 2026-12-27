"use client";
import {usePathname} from "next/navigation";
import {isSection,path,type Locale} from "@/lib/public/model";
export function LanguageLinks({locale}:{locale:Locale}){
  const pathname=usePathname();
  const section=pathname.split("/")[2]??"";
  // Detail pages offer their actual alternate slug within the course content.
  // Do not copy query strings (selected course slug, search, or arbitrary values).
  const current=isSection(section)?section:"home";
  return <>{(["ar","en"] as const).map(l=><a key={l} href={path(l,current)} lang={l} aria-current={locale===l?"true":undefined}>{l==="ar"?"العربية":"English"}</a>)}</>;
}
