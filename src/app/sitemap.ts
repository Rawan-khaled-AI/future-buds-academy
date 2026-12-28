import type {MetadataRoute} from "next";
import {publicRelease} from "@/server/public/indexing";
import {listPublicCourses} from "@/server/content/public";
import {coursePath,path,safeSlug,type Section} from "@/lib/public/model";
export const dynamic="force-dynamic";
const sections:(Section|"home")[]=["home","about","courses","teachers","reviews","contact","privacy"];
export default async function sitemap():Promise<MetadataRoute.Sitemap>{
  const {origin,indexing}=publicRelease();
  if(!origin||!indexing)return [];
  const items:MetadataRoute.Sitemap=[];
  for(const locale of ["ar","en"] as const){
    for(const section of sections)items.push({url:origin+path(locale,section),alternates:{languages:{ar:origin+path("ar",section),en:origin+path("en",section),"x-default":origin+path("ar",section)}}});
    // Bounded catalogue traversal; no silent truncation. Very large catalogues need sitemap splitting.
    for(let page=1;page<=100;page++){
      const result=await listPublicCourses({locale,page,limit:50,q:""});
      if(result.total>5000)throw new Error("Catalogue sitemap needs splitting");
      for(const course of result.items){
        const languages:Record<string,string>={};
        for(const l of ["ar","en"] as const){const slug=course.alternateSlugs[l];if(slug&&safeSlug(slug))languages[l]=origin+coursePath(l,slug);}
        if(languages.ar)languages["x-default"]=languages.ar;
        if(safeSlug(course.slug))items.push({url:origin+coursePath(locale,course.slug),alternates:{languages}});
      }
      if(page*50>=result.total)break;
      if(!result.items.length)throw new Error("Catalogue changed during sitemap generation");
    }
  }
  return [...new Map(items.map(item=>[item.url,item])).values()];
}
