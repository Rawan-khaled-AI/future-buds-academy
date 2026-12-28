// Full HTTP journey against a new disposable database. NEVER reads the real .env.
import assert from "node:assert/strict";
import {randomBytes,randomUUID,createHash} from "node:crypto";
import {spawn,spawnSync} from "node:child_process";
import {createServer} from "node:net";
import {existsSync} from "node:fs";
import {setTimeout as sleep} from "node:timers/promises";
import {PrismaMariaDb} from "@prisma/adapter-mariadb";
import {hashPassword} from "better-auth/crypto";
import sharp from "sharp";

const name="future-buds-e2e-"+randomUUID();
const root=randomBytes(24).toString("hex"),pwd=randomBytes(24).toString("hex");
const dbName="future_buds_e2e",dbUser="future_buds_e2e";
let container=false,server,db,step="preflight";
function docker(args,input){
  const r=spawnSync("docker",args,{input,maxBuffer:128*1024*1024,timeout:180000,windowsHide:true});
  if(r.status!==0)throw new Error("Docker operation failed");
  return r.stdout;
}
function mysql(sql,database=""){
  return docker(["exec","-i",name,"sh","-c",'MYSQL_PWD="$MARIADB_ROOT_PASSWORD" exec mariadb --batch --skip-column-names -uroot "$@"',"--",...(database?[database]:[])],Buffer.from(sql));
}
function phase(value){step=value;console.log("Checking: "+value);}
async function waitFor(check,limit=120){
  for(let i=0;i<limit;i++){try{if(await check())return;}catch{/* service is starting */}await sleep(1000);}
  throw new Error("Timed out");
}
async function freePort(){
  const s=createServer();await new Promise((resolve,reject)=>{s.once("error",reject);s.listen(0,"127.0.0.1",resolve);});
  const port=s.address().port;await new Promise(resolve=>s.close(resolve));return port;
}
try{
  assert(existsSync(".next/BUILD_ID"),"Run npm run build first");
  docker(["info","--format","{{.ServerVersion}}"]);
  phase("isolated MariaDB container");
  docker(["run","--rm","-d","--name",name,"-p","127.0.0.1::3306","-e","MARIADB_ROOT_PASSWORD="+root,"-e","MARIADB_DATABASE="+dbName,"-e","MARIADB_USER="+dbUser,"-e","MARIADB_PASSWORD="+pwd,"mariadb:11.8"]);
  container=true;
  await waitFor(async()=>{docker(["exec",name,"healthcheck.sh","--connect","--innodb_initialized"]);return true;});
  const addr=docker(["port",name,"3306/tcp"]).toString().trim();
  const match=addr.match(/^127\.0\.0\.1:(\d+)$/);assert(match,"Docker must bind loopback only");
  const dbPort=Number(match[1]),port=await freePort(),origin="http://127.0.0.1:"+port;
  const number="+12025550123"; // reserved fictional number; never open/send a chat.
  const env={...process.env,NODE_ENV:"production",DATABASE_URL:"mysql://"+dbUser+":"+pwd+"@127.0.0.1:"+dbPort+"/"+dbName,DATABASE_TLS:"disabled",SHADOW_DATABASE_URL:"",APP_BASE_URL:origin,BETTER_AUTH_SECRET:randomBytes(32).toString("hex"),AUTH_RATE_LIMIT_SECRET:randomBytes(32).toString("hex"),ACADEMY_WHATSAPP_PHONE:number,SITE_INDEXING_ENABLED:"false",NEXT_TELEMETRY_DISABLED:"1"};
  phase("apply checked-in migrations");
  const migrate=spawnSync(process.execPath,["node_modules/prisma/build/index.js","migrate","deploy"],{env,stdio:"ignore",timeout:180000,windowsHide:true});assert.equal(migrate.status,0);
  const {PrismaClient}=await import("../src/generated/prisma/client.ts");
  db=new PrismaClient({adapter:new PrismaMariaDb({host:"127.0.0.1",port:dbPort,user:dbUser,password:pwd,database:dbName,connectionLimit:1,timezone:"Z"})});
  assert(String((await db.$queryRaw`SELECT VERSION() AS version`)[0]?.version).toLowerCase().includes("mariadb"));
  const email="local-e2e@example.invalid",password=randomBytes(24).toString("hex"),id="e2e-admin";
  await db.user.create({data:{id,name:"Synthetic admin",email,isActive:true,accounts:{create:{id:randomUUID(),accountId:id,providerId:"credential",password:await hashPassword(password)}}}});
  phase("production server start");
  server=spawn(process.execPath,["node_modules/next/dist/bin/next","start","--hostname","127.0.0.1","--port",String(port)],{env,stdio:"ignore",windowsHide:true});
  let serverFailed=false;server.on("error",()=>{serverFailed=true;});
  async function req(path,{method="GET",body,cookie="",from=origin,headers={}}={}){
    return fetch(origin+path,{method,redirect:"manual",signal:AbortSignal.timeout(20000),headers:{...(method!=="GET"?{origin:from}:{}),...(cookie?{cookie}:{}),...(body!==undefined?{"content-type":"application/json"}:{}),...headers},...(body!==undefined?{body:JSON.stringify(body)}:{})});
  }
  await waitFor(async()=>!serverFailed&&!server.exitCode&&(await req("/api/ready")).status===200,60);
  let cookie="";
  async function json(path,body,expected=200,method="POST",from=origin){
    const r=await req(path,{method,body,cookie:path.startsWith("/api/public/")?"":cookie,from});assert.equal(r.status,expected,path);return r.json();
  }
  const adminContent="/api/admin/content/",adminRequests="/api/admin/requests/",publicContent="/api/public/content/",publicRequests="/api/public/requests/";
  phase("anonymous access, headers, origin, no public signup");
  const anonymous=await req("/api/admin/session");assert.equal(anonymous.status,401);assert.match(anonymous.headers.get("cache-control")??"",/no-store/);
  assert.equal((await req("/ar/admin/overview")).status,307);
  assert.equal((await req("/api/auth/sign-up/email",{method:"POST",body:{}})).status,404);
  assert.equal((await req("/api/auth/sign-in/email",{method:"POST",body:{email,password},from:"https://invalid.example"})).status,403);
  const login=await req("/api/auth/sign-in/email",{method:"POST",body:{email,password}});assert.equal(login.status,200);assert.deepEqual(await login.json(),{ok:true});
  const cookies=login.headers.getSetCookie();assert(cookies.some(v=>v.includes("session_token=")&&/httponly/i.test(v)));cookie=cookies.map(v=>v.split(";")[0]).join("; ");
  assert.equal((await req("/api/admin/session",{cookie})).status,200);
  phase("content lifecycle and fixed WhatsApp");
  const setting={academyNameAr:"اختبار",academyNameEn:"Synthetic academy",officialPhone:null,email:null,hours:{ar:null,en:null}};
  await json(adminContent+"settings",{...setting,whatsappPhone:"+12025550124"},400);
  await json(adminContent+"settings",setting,201);
  await json(adminRequests+"templates",{purpose:"PUBLIC_CONTACT",locale:"en",content:"Synthetic public message"},403);
  await db.messageTemplate.create({data:{purpose:"PUBLIC_CONTACT",locale:"en",content:"Synthetic public message"}});
  const wa=await (await req(publicRequests+"whatsapp?locale=en")).json();
  assert.equal(new URL(wa.url).pathname,"/"+number.slice(1));
  const stageData={code:"e2e-stage",nameAr:"مرحلة",nameEn:"Synthetic stage",active:true};
  await json(adminContent+"stages",stageData,403);
  const stage=(await db.educationStage.create({data:stageData})).id;
  const gradeData={stageId:stage,code:"e2e-grade",nameAr:"صف",nameEn:"Synthetic grade",active:true};
  await json(adminContent+"grades",gradeData,403);
  const grade=(await db.grade.create({data:gradeData})).id;
  await json(adminContent+"settings?id=academy-contact",{...setting,academyNameEn:"Changed"},403,"PUT");
  await json(adminContent+"pages",{pageKey:"about",blockKey:"vision",enabled:true,translations:{ar:{heading:"رؤية"},en:{heading:"Vision"}}},403);
  const subject=(await json(adminContent+"subjects",{code:"e2e-subject",nameAr:"مادة",nameEn:"Synthetic subject",active:true},201)).id;
  const course={status:"DRAFT",translations:{ar:{slug:"e2e-ar",title:"كورس اختبار"},en:{slug:"e2e-en",title:"Synthetic course"}},price:"120.00",currency:"EGP",showPrice:false,stageIds:[stage],gradeIds:[grade],subjectIds:[subject],teacherIds:[],ageMin:8,ageMax:12};
  const courseId=(await json(adminContent+"courses",course,201)).id;
  assert.equal((await req(publicContent+"courses?locale=en&slug=e2e-en")).status,404);
  await json(adminContent+"courses?id="+courseId,{...course,status:"PUBLISHED"},200,"PUT");
  const published=await (await req(publicContent+"courses?locale=en&slug=e2e-en")).json();
  assert.equal(published.items[0].id,courseId);assert(!("price" in published.items[0]));
  const page=await req("/en/courses/e2e-en");assert.equal(page.status,200);assert.match(await page.text(),/Synthetic course/);
  assert.equal(page.headers.get("x-frame-options"),"DENY");assert.equal(page.headers.get("x-content-type-options"),"nosniff");assert(!page.headers.has("x-powered-by"));
  const robots=await req("/robots.txt");assert.match(await robots.text(),/Disallow:\s*\//);
  const sitemap=await req("/sitemap.xml");assert(!((await sitemap.text()).includes("/admin")));
  phase("media upload, private draft, public attachment");
  const png=await sharp({create:{width:32,height:32,channels:3,background:"#123456"}}).png().toBuffer();
  const upload=await fetch(origin+"/api/admin/media",{method:"POST",headers:{origin,cookie,"content-type":"image/png","x-media-approved":"true"},body:png,signal:AbortSignal.timeout(20000)});
  assert.equal(upload.status,201);
  const media=(await upload.json()).item;
  assert.equal((await req("/api/media/"+media.storageKey)).status,404);
  await json("/api/admin/media/"+media.id,{action:"alt",altAr:"اختبار",altEn:"Synthetic image"});
  await json("/api/admin/media/"+media.id,{action:"attach",target:"logo"},403);
  await json("/api/admin/media/"+media.id,{action:"attach",target:"course",targetId:courseId});
  const img=await req("/api/media/"+media.storageKey);assert.equal(img.status,200);assert.match(img.headers.get("content-type"),/image\/webp/);
  const hash=createHash("sha256").update(Buffer.from(await img.arrayBuffer())).digest("hex");
  phase("direct teacher image and approved review image lifecycle");
  async function uploadSynthetic(){
    const response=await fetch(origin+"/api/admin/media",{method:"POST",headers:{origin,cookie,"content-type":"image/png","x-media-approved":"true"},body:png,signal:AbortSignal.timeout(20000)});
    assert.equal(response.status,201);return (await response.json()).item;
  }
  const teacherMedia=await uploadSynthetic();
  const teacher={status:"DRAFT",translations:{ar:{name:"مدرس اختبار"},en:{name:"Synthetic teacher"}},imageId:teacherMedia.id};
  await json(adminContent+"teachers",teacher,400); // alt text required
  await json("/api/admin/media/"+teacherMedia.id,{action:"alt",altAr:"صورة اختبار",altEn:"Synthetic teacher image"});
  await json(adminContent+"teachers",{...teacher,imageId:"missing-media"},400);
  const teacherId=(await json(adminContent+"teachers",teacher,201)).id;
  assert.equal((await req("/api/media/"+teacherMedia.storageKey)).status,404);
  await json(adminContent+"teachers?id="+teacherId,{...teacher,status:"PUBLISHED"},200,"PUT");
  assert.equal((await req("/api/media/"+teacherMedia.storageKey)).status,200);
  const teacherItems=(await (await req(publicContent+"teachers?locale=en")).json()).items;
  assert.equal(teacherItems.find(x=>x.id===teacherId).image.url,"/api/media/"+teacherMedia.storageKey);
  const {imageId:ignoredTeacherImage,...teacherWithoutImage}=teacher;
  assert.equal(ignoredTeacherImage,teacherMedia.id);
  await json(adminContent+"teachers?id="+teacherId,{...teacherWithoutImage,status:"PUBLISHED"},200,"PUT");
  assert.equal((await db.teacher.findUnique({where:{id:teacherId}})).imageId,teacherMedia.id);
  await json("/api/admin/media/"+teacherMedia.id,{action:"delete",confirmed:true},409);
  await json(adminContent+"teachers?id="+teacherId,{...teacher,status:"ARCHIVED"},200,"PUT");
  assert.equal((await req("/api/media/"+teacherMedia.storageKey)).status,404);

  const reviewMedia=await uploadSynthetic();
  await json("/api/admin/media/"+reviewMedia.id,{action:"alt",altAr:"تقييم اختبار",altEn:"Synthetic review image"});
  const review={status:"DRAFT",permissionConfirmed:false,translations:{ar:{text:"تقييم اختبار"},en:{text:"Synthetic review"}},imageId:reviewMedia.id};
  const reviewId=(await json(adminContent+"reviews",review,201)).id;
  assert.equal((await req("/api/media/"+reviewMedia.storageKey)).status,404);
  await json(adminContent+"reviews?id="+reviewId,{...review,status:"PUBLISHED"},400,"PUT");
  await json(adminContent+"reviews?id="+reviewId,{...review,status:"PUBLISHED",permissionConfirmed:true},200,"PUT");
  const reviewList=(await (await req(publicContent+"reviews?locale=en")).json()).items;
  assert.equal(reviewList.find(x=>x.id===reviewId).image.url,"/api/media/"+reviewMedia.storageKey);
  assert.equal((await req("/api/media/"+reviewMedia.storageKey)).status,200);
  assert.match(await (await req("/en/reviews")).text(),/Synthetic review image/);
  await json("/api/admin/media/"+reviewMedia.id,{action:"delete",confirmed:true},409);
  await json(adminContent+"reviews?id="+reviewId,{...review,status:"DRAFT",permissionConfirmed:false},200,"PUT");
  assert.equal((await req("/api/media/"+reviewMedia.storageKey)).status,404);
  await json("/api/admin/media/"+reviewMedia.id,{action:"detach",target:"review",targetId:reviewId});
  await json("/api/admin/media/"+reviewMedia.id,{action:"attach",target:"review",targetId:reviewId});
  assert.equal((await req("/api/media/"+reviewMedia.storageKey)).status,404);
  await json(adminContent+"reviews?id="+reviewId,{...review,imageId:null},200,"PUT");
  await json("/api/admin/media/"+reviewMedia.id,{action:"delete",confirmed:true});
  phase("privacy gate, registration, deduplication, follow-up, inquiry");
  const student={requestToken:randomUUID(),locale:"en",studentName:"Synthetic student",ageYears:10,stageId:stage,gradeId:grade,courseId,guardianPhone:"+12025550125",whatsappPhone:"+12025550125",notes:null,consentVersion:"e2e-v1",consentActor:"GUARDIAN",consentAccepted:true};
  await json(publicRequests+"registrations",student,409);
  const policy={policyText:"Synthetic policy",guardianConsentText:"Synthetic guardian consent",adultConsentText:"Synthetic adult consent"};
  await json(adminRequests+"privacy",{version:"e2e-v1",approved:true,translations:{ar:policy,en:policy}},403);
  await db.privacyPolicyVersion.createMany({data:["ar","en"].map(locale=>({locale,version:"e2e-v1",...policy,publishedAt:new Date()}))});
  await json(publicRequests+"registrations",student,403,"POST","https://invalid.example");
  await json(publicRequests+"registrations",{...student,guardianPhone:null},400);
  await json(publicRequests+"registrations",student);
  await json(publicRequests+"registrations",student);
  const regs=await json(adminRequests+"registrations",{action:"search",q:"Synthetic student"});
  assert.equal(regs.total,1);assert(!("requestToken" in regs.items[0]));assert.equal(regs.items[0].gradeLabelSnapshot,"Synthetic grade");assert.equal(regs.items[0].guardianPhone,student.guardianPhone);
  await db.messageTemplate.create({data:{purpose:"REGISTRATION_FOLLOWUP",locale:"en",content:"Hello {studentName}, {grade}, {subject}"}});
  const follow=await json(adminRequests+"registrations",{action:"whatsapp",id:regs.items[0].id});
  const followUrl=new URL(follow.url);assert.equal(followUrl.pathname,"/12025550125");assert.match(followUrl.searchParams.get("text"),/Synthetic student, Synthetic grade, Synthetic subject/);
  await json(adminRequests+"registrations",{action:"status",id:regs.items[0].id,status:"CONTACTED"});
  const inquiry={locale:"en",requestToken:randomUUID(),name:"Synthetic parent",topic:"Synthetic inquiry",message:"Test",phone:"+12025550126",whatsappPhone:"+12025550126"};
  await json(publicRequests+"inquiries",{...inquiry,phone:null},400);
  await json(publicRequests+"inquiries",inquiry);
  const inquiries=await json(adminRequests+"inquiries",{action:"search",q:"Synthetic parent"});assert.equal(inquiries.total,1);assert.equal(inquiries.items[0].phone,inquiry.phone);
  await db.messageTemplate.create({data:{purpose:"INQUIRY_FOLLOWUP",locale:"en",content:"Hello {name}, regarding {topic}"}});
  const inquiryFollow=await json(adminRequests+"inquiries",{action:"whatsapp",id:inquiries.items[0].id});
  const inquiryUrl=new URL(inquiryFollow.url);assert.equal(inquiryUrl.pathname,"/12025550126");
  assert.equal(inquiryUrl.searchParams.get("text"),"Hello Synthetic parent, regarding Synthetic inquiry");
  assert.equal((await req(adminRequests+"inquiries",{method:"POST",body:{action:"whatsapp",id:inquiries.items[0].id}})).status,401);
  const regPage=await req("/en/register?course=e2e-en");assert.equal(regPage.status,200);assert.match(await regPage.text(),/Synthetic guardian consent/);
  phase("logout and private session revocation");
  await json("/api/auth/sign-out",{});assert.equal((await req("/api/admin/session",{cookie})).status,401);
  phase("backup and restore into a separate disposable schema");
  const dump=docker(["exec",name,"sh","-c",'MYSQL_PWD="$MARIADB_ROOT_PASSWORD" exec mariadb-dump -uroot --single-transaction --quick --hex-blob --skip-lock-tables "$1"',"--",dbName]);
  assert(dump.length>1000);
  mysql("CREATE DATABASE future_buds_restore CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;");
  docker(["exec","-i",name,"sh","-c",'MYSQL_PWD="$MARIADB_ROOT_PASSWORD" exec mariadb -uroot future_buds_restore'],dump);
  const verify="SELECT COUNT(*) FROM Registration; SELECT COUNT(*) FROM Inquiry; SELECT COUNT(*) FROM MediaPayload; SELECT COUNT(*) FROM Testimonial; SELECT COUNT(*) FROM Teacher WHERE imageId IS NOT NULL; SELECT LOWER(SHA2(data,256)) FROM MediaPayload ORDER BY mediaId;";
  const original=mysql(verify,dbName).toString(),restored=mysql(verify,"future_buds_restore").toString();
  assert.equal(restored,original);assert(original.includes(hash));assert.equal(original.trim().split(/\s+/)[0],"1");
  phase("archiving removes public media and course");
  const relog=await req("/api/auth/sign-in/email",{method:"POST",body:{email,password}});assert.equal(relog.status,200);cookie=relog.headers.getSetCookie().map(v=>v.split(";")[0]).join("; ");
  await json(adminContent+"courses?id="+courseId,{...course,status:"ARCHIVED"},200,"PUT");
  assert.equal((await req(publicContent+"courses?locale=en&slug=e2e-en")).status,404);assert.equal((await req("/api/media/"+media.storageKey)).status,404);
  console.log("PASS: HTTP E2E + synthetic backup/restore. No real data, credentials or messages used.");
}catch{
  console.error("FAILED at: "+step+". No sensitive response body or credentials printed.");process.exitCode=1;
}finally{
  if(db)await db.$disconnect().catch(()=>{process.exitCode=1;});
  if(server){server.kill();await Promise.race([new Promise(resolve=>server.once("exit",resolve)),sleep(2000)]);}
  if(container){try{docker(["rm","-f",name]);}catch{console.error("Cleanup failed; remove only isolated container: "+name);process.exitCode=1;}}
}
