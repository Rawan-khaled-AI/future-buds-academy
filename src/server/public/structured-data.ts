import "server-only";
import {publicRelease} from "./indexing";
import {path,type Locale} from "@/lib/public/model";

// All values originate from validated, public projections; no raw HTML or private data.
export function organizationData(locale:Locale,name:string|null|undefined,socials:{url:string}[]){
  const {origin,indexing}=publicRelease();
  if(!origin||!indexing||!name)return null;
  return {"@context":"https://schema.org","@type":"EducationalOrganization","@id":origin+"/#academy",name,url:origin+path(locale),logo:origin+"/brand/logo.webp",sameAs:socials.map(s=>s.url)};
}
export function safeJsonLd(value:object) {
  return JSON.stringify(value).replace(/</g,"\\u003c");
}
