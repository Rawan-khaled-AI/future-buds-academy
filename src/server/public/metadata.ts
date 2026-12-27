import "server-only";
import type {Metadata} from "next";
import {coursePath,path,safeSlug,type Locale,type Section} from "@/lib/public/model";
import {publicRelease} from "./indexing";

export function pageMetadata(locale:Locale,section:Section|"home",title:string,description:string|null=null):Metadata {
  const {origin:base,indexing}=publicRelease();
  const index=indexing&&section!=="register";
  return {title,description,robots:{index,follow:index},...(base?{alternates:{canonical:base+path(locale,section),languages:{ar:base+path("ar",section),en:base+path("en",section)}}}:{})};
}
export function courseMetadata(locale:Locale,course:{title:string;description:string|null;slug:string;alternateSlugs:Record<string,string>}):Metadata {
  const {origin:base,indexing}=publicRelease();
  const languages:Record<string,string>={};
  if(base)for(const l of ["ar","en"] as const){const slug=course.alternateSlugs[l];if(slug&&safeSlug(slug))languages[l]=base+coursePath(l,slug);}
  return {title:course.title,description:course.description?.slice(0,160)??null,robots:{index:indexing,follow:indexing},...(base?{alternates:{canonical:base+coursePath(locale,course.slug),languages}}:{})};
}
