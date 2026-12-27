import "server-only";
import {cache} from "react";
import {getPublicTaxonomy,getPublicContact,listPublicCourses,listPublicTeachers,listPublicReviews,listPublicPage} from "@/server/content/public";
import {getBrand} from "@/server/media/storage";
import {currentPrivacy,publicWhatsApp} from "@/server/requests/public";
import {filterQuery,safeSlug,type Locale,type Search} from "@/lib/public/model";

// Server rendering uses the same published-only projections as the public APIs;
// no internal HTTP self-request, build-time database connection, or host-header trust.
export const shellData=cache(async(locale:Locale)=> {
  const [contact,brand,whatsapp]=await Promise.all([getPublicContact(locale),getBrand(locale),publicWhatsApp(locale)]);
  return {...contact,...brand,...whatsapp};
});
export const taxonomyData=cache(getPublicTaxonomy);
export const policyData=cache(currentPrivacy);
export const blocksData=cache(listPublicPage);
export const courseData=cache(async(locale:Locale,slug:string)=>{
  if(!safeSlug(slug)) return null;
  const result=await listPublicCourses({locale,slug,page:1,limit:1,q:""});
  return result.items[0]??null;
});
export async function courseList(locale:Locale,search:Search) {
  const taxonomy=await taxonomyData(locale);
  const filters=filterQuery(search,taxonomy);
  return {taxonomy,filters,...await listPublicCourses({locale,...filters})};
}
export const teachersData=(locale:Locale,page=1)=>listPublicTeachers(locale,{page,limit:12,q:""});
export const reviewsData=(locale:Locale,page=1)=>listPublicReviews(locale,{page,limit:12,q:""});
export const homeCourses=(locale:Locale)=>listPublicCourses({locale,page:1,limit:3,q:""});
