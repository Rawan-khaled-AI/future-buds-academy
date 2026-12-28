// One-time, local-only onboarding via the existing authenticated admin API.
// Never writes .env, never updates existing content, no privileged DB connection.
import {readFileSync,existsSync} from "node:fs";
import {parse} from "dotenv";

const draft=JSON.parse(readFileSync(new URL("../content/academy-review.json",import.meta.url),"utf8"));
const preview=process.argv.length===2||process.argv[2]==="--preview";
const apply=process.argv[2]==="--apply";
const publishPreview=apply&&process.argv[3]==="--publish-local-preview";
if((!preview&&!apply)||(preview&&process.argv.length>3)||(apply&&process.argv.length>3&&(!publishPreview||process.argv.length!==4))){
  console.error("Use --preview, --apply, or --apply --publish-local-preview.");process.exit(1);
}
console.log("Client questionnaire content (review before applying):",{
  pages:draft.pages.length,stages:draft.stages.length,grades:draft.stages.reduce((n,s)=>n+s.grades.length,0),
  subjects:draft.subjects.length,draftCourses:draft.courses.length,socials:draft.socials.length,templates:draft.templates.length
});
if(preview){console.log("Preview only. No database changes. Review content/academy-review.json and docs/APPROVED-UI-V2.md.");process.exit(0);}
let cookie="";
const base="http://localhost:3000";
let authenticated=false;
const stats={created:0,skipped:0,publishedCourses:0,draftCourses:0};
async function api(path,method="GET",body){
  if(!path.startsWith("/api/"))throw new Error("Invalid endpoint");
  const r=await fetch(base+path,{method,redirect:"error",headers:{origin:base,...(cookie?{cookie}:{}),...(body?{"content-type":"application/json"}:{})},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(15000)});
  if(!r.ok)throw new Error("Request failed: "+path.split("?")[0]+" HTTP "+r.status);
  return {r,data:await r.json()};
}
async function all(resource){
  const list=[];
  for(let page=1;page<=1000;page++){
    const {data}=await api("/api/admin/content/"+resource+"?limit=50&page="+page);
    list.push(...data.items);
    if(list.length>=data.total)return list;
    if(!data.items.length)throw new Error("Invalid pagination");
  }
  throw new Error("Catalogue too large for onboarding.");
}
async function ensure(resource,rows,predicate,body){
  const matches=rows.filter(predicate);
  if(matches.length>1)throw new Error("Ambiguous existing "+resource+"; resolve via dashboard before continuing.");
  if(matches.length){stats.skipped++;return matches[0];}
  const {data}=await api("/api/admin/content/"+resource,"POST",body);
  if(!data.ok||typeof data.id!=="string")throw new Error("Unconfirmed save: "+resource);
  const row={...body,id:data.id};rows.push(row);stats.created++;return row;
}
try{
  const env=parse(readFileSync(".env"));
  const database=new URL(env.DATABASE_URL??"");
  if(env.APP_BASE_URL!==base||!["127.0.0.1","localhost"].includes(database.hostname)||database.port!=="3307"||database.pathname!=="/future_buds_dev"||process.env.NODE_ENV==="production"||process.env.DATABASE_URL&&process.env.DATABASE_URL!==env.DATABASE_URL||process.env.APP_BASE_URL&&process.env.APP_BASE_URL!==base)throw new Error("Refuses non-local configuration.");
  for(const file of [".env.local",".env.production",".env.production.local"]){
    if(existsSync(file)){const extra=parse(readFileSync(file));if(extra.DATABASE_URL&&extra.DATABASE_URL!==env.DATABASE_URL||extra.APP_BASE_URL&&extra.APP_BASE_URL!==base)throw new Error("Refuses conflicting runtime environment overrides.");}
  }
  const email=process.env.FB_IMPORT_EMAIL,password=process.env.FB_IMPORT_PASSWORD;
  delete process.env.FB_IMPORT_PASSWORD;delete process.env.FB_IMPORT_EMAIL;
  if(!email||!password)throw new Error("Set temporary import credentials from secure input first.");
  if(publishPreview)console.log("LOCAL PREVIEW ONLY: new classified courses will be published on this local database. Unclassified courses remain drafts.");
  const {r,data}=await api("/api/auth/sign-in/email","POST",{email,password});
  if(!data.ok)throw new Error("Sign-in not confirmed.");
  cookie=r.headers.getSetCookie().map(v=>v.split(";")[0]).join("; ");
  if(!cookie)throw new Error("No authenticated session.");
  await api("/api/admin/session");authenticated=true;
  const [pages,stages,grades,subjects,courses,settings,socials]=await Promise.all(["pages","stages","grades","subjects","courses","settings","socials"].map(all));
  const fixed=(rows,predicate)=>{const matches=rows.filter(predicate);if(matches.length!==1)throw new Error("Run configure-academy-fixed.mjs --local-preview and review the fixed configuration first.");return matches[0];};
  for(const p of draft.pages.filter(p=>p.pageKey==="about"&&["vision","mission","goals"].includes(p.blockKey)))fixed(pages,r=>r.pageKey===p.pageKey&&r.blockKey===p.blockKey);
  const {data:templates}=await api("/api/admin/requests/templates");
  for(const t of draft.templates)fixed(templates.items,r=>r.purpose===t.purpose&&r.locale===t.locale);
  for(const p of draft.pages.filter(p=>!(p.pageKey==="about"&&["vision","mission","goals"].includes(p.blockKey))))await ensure("pages",pages,r=>r.pageKey===p.pageKey&&r.blockKey===p.blockKey,p);
  const stageMap=new Map(),subjectMap=new Map(),gradeMap=new Map();
  for(const s of draft.stages){
    const {grades:children,ageMin,ageMax}=s;
    const stage=fixed(stages,r=>r.code===s.code||r.nameAr===s.nameAr||r.nameEn===s.nameEn);
    stageMap.set(s.code,{...stage,ageMin,ageMax});
    if(stage.active)for(const g of children)gradeMap.set(g.code,fixed(grades,r=>r.stageId===stage.id&&(r.code===g.code||r.nameAr===g.nameAr||r.nameEn===g.nameEn)));
  }
  for(const s of draft.subjects)subjectMap.set(s.code,await ensure("subjects",subjects,r=>r.code===s.code||r.nameAr===s.nameAr||r.nameEn===s.nameEn,s));
  for(const c of draft.courses){
    const selected=(c.stageCodes??(c.stageCode?[c.stageCode]:[])).map(code=>stageMap.get(code));
    const subject=c.subjectCode?subjectMap.get(c.subjectCode):null;
    if(selected.some(stage=>!stage?.active)||c.subjectCode&&!subject?.active){stats.skipped++;continue;}
    const gradeIds=(c.gradeCodes??[]).map(code=>gradeMap.get(code)?.active?gradeMap.get(code).id:undefined);
    if(gradeIds.some(id=>!id)){stats.skipped++;continue;}
    // Existing API records use an array; newly created rows retain the bilingual input object.
    const match=r=>Object.values(r.translations??{}).some(t=>t.slug===c.slug||t.title===c.titleAr||t.title===c.titleEn);
    const alreadyExists=courses.some(match);
    const status=publishPreview&&selected.length>0&&subject?"PUBLISHED":"DRAFT";
    await ensure("courses",courses,match,{status,sortOrder:draft.courses.indexOf(c)*10,translations:{ar:{slug:c.slug,title:c.titleAr,...c.details?.ar},en:{slug:c.slug,title:c.titleEn,...c.details?.en}},stageIds:selected.map(s=>s.id),subjectIds:subject?[subject.id]:[],gradeIds,ageMin:Object.hasOwn(c,"ageMin")?c.ageMin:selected[0]?.ageMin??null,ageMax:Object.hasOwn(c,"ageMax")?c.ageMax:selected[0]?.ageMax??null,showPrice:false});
    if(!alreadyExists)stats[status==="PUBLISHED"?"publishedCourses":"draftCourses"]++;
  }
  if(settings.length)stats.skipped++;else await ensure("settings",settings,()=>false,draft.contact);
  for(const s of draft.socials)await ensure("socials",socials,r=>r.platform===s.platform,s);
  console.log("Onboarding completed:",stats,"Existing courses were not modified. Fixed configuration is managed separately by the reviewed operator command.");
}catch(error){console.error("Stopped safely:",error instanceof Error?error.message:"Unknown error",stats,"Existing records were not overwritten. Previously completed creates remain; rerun after reviewing the cause.");process.exitCode=1;}
finally{if(authenticated)try{await api("/api/auth/sign-out","POST",{});}catch{console.warn("Sign-out not confirmed; session expires according to current security settings.");}cookie="";}
