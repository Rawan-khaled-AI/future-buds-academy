import type {MetadataRoute} from "next";
import {publicRelease} from "@/server/public/indexing";
export const dynamic="force-dynamic";
export default function robots():MetadataRoute.Robots {
  const {origin,indexing}=publicRelease();
  if(!origin||!indexing)return {rules:{userAgent:"*",disallow:"/"}};
  return {rules:{userAgent:"*",allow:["/","/api/media/"],disallow:["/ar/admin","/en/admin","/api/","/ar/register","/en/register"]},sitemap:origin+"/sitemap.xml"};
}
