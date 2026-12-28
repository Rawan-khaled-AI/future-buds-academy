// Trusted operator command, never exposed through HTTP. No destructive writes.
import {readFileSync,existsSync} from "node:fs";
import {parse} from "dotenv";
import {z} from "zod";
import {PrismaMariaDb} from "@prisma/adapter-mariadb";

const local=process.argv.length===3&&process.argv[2]==="--local-preview";
const approved=process.argv.length===6&&process.argv[2]==="--approved"&&process.argv[4]==="--database";
const read=path=>JSON.parse(readFileSync(path,"utf8"));
const source=read(new URL("../content/academy-review.json",import.meta.url));
const translation=z.object({policyText:z.string().trim().min(1).max(12000),guardianConsentText:z.string().trim().min(1).max(2000),adultConsentText:z.string().trim().min(1).max(2000).nullable()}).strict();
const policySchema=z.object({version:z.string().regex(/^[A-Za-z0-9_-]{1,64}$/),approved:z.literal(true),translations:z.object({ar:translation,en:translation}).strict()}).strict();
let db;
let phase="configuration";
try{
  if(!local&&!approved)throw new Error("usage");
  const env=local?parse(readFileSync(".env")):process.env;
  if(local){
    for(const file of [".env.local",".env.production",".env.production.local"]){
      if(existsSync(file)){
        const extra=parse(readFileSync(file));
        if(["DATABASE_URL","APP_BASE_URL","DATABASE_TLS"].some(k=>extra[k]!==undefined&&extra[k]!==env[k]))throw new Error("Conflicting runtime overrides");
      }
    }
    if(["DATABASE_URL","APP_BASE_URL","DATABASE_TLS"].some(k=>process.env[k]!==undefined&&process.env[k]!==env[k]))throw new Error("Conflicting environment");
  }
  const url=new URL(env.DATABASE_URL??"");
  const origin=new URL(env.APP_BASE_URL??"");
  const hostname=url.hostname, port=Number(url.port||3306), database=decodeURIComponent(url.pathname.slice(1));
  const user=decodeURIComponent(url.username), password=decodeURIComponent(url.password);
  const tls=env.DATABASE_TLS??"disabled";
  const loopback=["127.0.0.1","localhost"].includes(hostname);
  if(url.protocol!=="mysql:"||url.search||url.hash||!user||!password||!/^[A-Za-z0-9_-]{1,64}$/.test(database)||!["disabled","required"].includes(tls)||(!loopback&&tls!=="required"))throw new Error("invalid target");
  if(local){
    if(hostname!=="127.0.0.1"||port!==3307||database!=="future_buds_dev"||user!=="future_buds_app"||tls!=="disabled"||origin.origin!=="http://localhost:3000"||process.env.NODE_ENV==="production")throw new Error("not local");
  }else{
    if(database!==process.argv[5]||database==="future_buds_dev"||origin.protocol!=="https:"||["localhost","127.0.0.1"].includes(origin.hostname))throw new Error("not approved target");
  }
  const policy=policySchema.parse(read(local?new URL("../content/academy-privacy-preview.json",import.meta.url):process.argv[3]));
  if(!local&&policy.version.startsWith("local-preview-"))throw new Error("preview not allowed");
  const {PrismaClient}=await import("../src/generated/prisma/client.ts");
  db=new PrismaClient({adapter:new PrismaMariaDb({host:hostname,port,user,password,database,ssl:tls==="required",connectionLimit:1,connectTimeout:5000,timezone:"Z"})});
  phase="database connection";
  if(!String((await db.$queryRaw`SELECT VERSION() AS version`)[0]?.version).toLowerCase().includes("mariadb"))throw new Error("engine");
  phase="transaction";
  const result=await db.$transaction(async tx=>{
    const admins=await tx.user.findMany({where:{isActive:true},select:{id:true},take:2});
    if(admins.length!==1)throw new Error("single active administrator required");
    let created=0, preserved=0;
    const match=async(model,where,data)=>{
      const rows=await model.findMany({where,take:2});
      if(rows.length>1)throw new Error("ambiguous fixed records");
      if(rows.length){preserved++;return rows[0];}
      created++;return model.create({data});
    };
    const aliases=x=>({OR:[{code:x.code},{nameAr:x.nameAr},{nameEn:x.nameEn}]});
    for(const {grades,ageMin,ageMax,...data} of source.stages){
      void ageMin;void ageMax;
      const stage=await match(tx.educationStage,aliases(data),data);
      if(!stage.active)throw new Error("inactive fixed stage");
      for(const g of grades){
        const grade=await match(tx.grade,{stageId:stage.id,...aliases(g)},{stageId:stage.id,...g});
        if(!grade.active)throw new Error("inactive fixed grade");
      }
    }
    for(const p of source.pages.filter(p=>p.pageKey==="about"&&["vision","mission","goals"].includes(p.blockKey))){
      const {translations,...fields}=p;
      await match(tx.pageBlock,{pageKey:p.pageKey,blockKey:p.blockKey},{...fields,translations:{create:Object.entries(translations).map(([locale,data])=>({locale,...data}))}});
    }
    for(const t of source.templates)await match(tx.messageTemplate,{purpose:t.purpose,locale:t.locale},t);
    await match(tx.siteSetting,{key:"academy-contact"},{key:"academy-contact",value:source.contact});
    const existing=await tx.privacyPolicyVersion.findMany({where:{version:policy.version}});
    let privacy="preserved";
    if(existing.length){
      if(existing.length!==2||existing.some(row=>!row.publishedAt||Object.entries(policy.translations[row.locale]).some(([k,v])=>row[k]!==v)))throw new Error("immutable version conflict");
    }else if(local&&await tx.privacyPolicyVersion.count({where:{publishedAt:{not:null}}})){
      privacy="existing published policy retained";
    }else{
      const publishedAt=new Date();
      await tx.privacyPolicyVersion.createMany({data:Object.entries(policy.translations).map(([locale,text])=>({version:policy.version,locale,...text,publishedAt}))});
      created+=2;privacy="published";
    }
    if(created)await tx.auditEvent.create({data:{actorId:admins[0].id,action:"FIXED_CONFIG_SEED",entityType:"academy-config",entityId:policy.version}});
    return {created,preserved,privacy};
  },{isolationLevel:"Serializable",timeout:30000,maxWait:5000});
  console.log("Fixed academy configuration:",result);
  if(local)console.log("Local preview only. Use synthetic data; do not deploy this policy.");
}catch{
  console.error("Fixed configuration stopped safely at "+phase+". Confirm target, credentials, migration status, single active admin and existing versions. No secret printed.");
  process.exitCode=1;
}finally{if(db)await db.$disconnect();}
