// Local-only exact-match content refinement; never overwrites a customized field.
import {readFileSync,existsSync} from "node:fs";
import {parse} from "dotenv";
import {PrismaMariaDb} from "@prisma/adapter-mariadb";
const plan=JSON.parse(readFileSync(new URL("../content/catalogue-copy-refinement.json",import.meta.url),"utf8"));
const mode=process.argv[2];
let db;
let phase="configuration";
try{
  if(!["--preview","--apply"].includes(mode)||process.argv.length!==3)throw new Error("Use --preview or --apply");
  const env=parse(readFileSync(".env"));
  for(const file of [".env.local",".env.production",".env.production.local"]){
    if(existsSync(file))throw new Error("Resolve environment overrides first");
  }
  for(const k of ["DATABASE_URL","APP_BASE_URL","DATABASE_TLS"])if(process.env[k]!==undefined&&process.env[k]!==env[k])throw new Error("Conflicting environment");
  const url=new URL(env.DATABASE_URL??"");
  if(url.protocol!=="mysql:"||url.hostname!=="127.0.0.1"||url.port!=="3307"||url.pathname!=="/future_buds_dev"||decodeURIComponent(url.username)!=="future_buds_app"||!url.password||url.search||url.hash||(env.DATABASE_TLS??"disabled")!=="disabled"||env.APP_BASE_URL!=="http://localhost:3000"||process.env.NODE_ENV==="production")throw new Error("Not local");
  const {PrismaClient}=await import("../src/generated/prisma/client.ts");
  db=new PrismaClient({adapter:new PrismaMariaDb({host:"127.0.0.1",port:3307,database:"future_buds_dev",user:"future_buds_app",password:decodeURIComponent(url.password),connectionLimit:1,connectTimeout:5000,timezone:"Z"})});
  phase="engine";
  if(!String((await db.$queryRaw`SELECT VERSION() AS version`)[0]?.version).toLowerCase().includes("mariadb"))throw new Error("Wrong engine");
  phase="transaction";
  const result=await db.$transaction(async tx=>{
    const counts={eligible:0,updated:0,alreadyRefined:0,missing:0,customized:0};
    const admins=mode==="--apply"?await tx.user.findMany({where:{isActive:true},select:{id:true},take:2}):[];
    if(mode==="--apply"&&admins.length!==1)throw new Error("Expected exactly one active administrator");
    for(const entry of plan){
      let model,where,field=entry.field;
      if(entry.kind==="subject"&&field==="nameAr"){model=tx.subject;where={code:entry.key};}
      else if(entry.kind==="stage"&&field==="nameAr"){model=tx.educationStage;where={code:entry.key};}
      else if(entry.kind==="grade"&&field==="nameAr"){
        const [stageCode,gradeCode]=entry.key.split(":");
        const stage=await tx.educationStage.findUnique({where:{code:stageCode},select:{id:true}});
        if(!stage){counts.missing++;continue;}
        model=tx.grade;where={stageId:stage.id,code:gradeCode};
      }else if(entry.kind==="course"&&["titleAr","description","durationText","scheduleText","studyModeText"].includes(field)){
        model=tx.courseTranslation;where={locale:"ar",slug:entry.key};if(field==="titleAr")field="title";
      }else throw new Error("Invalid plan");
      const rows=await model.findMany({where,select:{[field]:true},take:2});
      if(rows.length>1)throw new Error("Ambiguous row");
      if(!rows.length){counts.missing++;continue;}
      if(rows[0][field]===entry.after){counts.alreadyRefined++;continue;}
      if(rows[0][field]!==entry.before){counts.customized++;continue;}
      counts.eligible++;
      if(mode==="--apply"){
        const changed=await model.updateMany({where:{...where,[field]:entry.before},data:{[field]:entry.after}});
        if(changed.count!==1)throw new Error("Concurrent modification");
        counts.updated++;
      }
    }
    if(counts.updated)await tx.auditEvent.create({data:{actorId:admins[0].id,action:"CATALOGUE_COPY_REFINEMENT",entityType:"academy-config",entityId:"catalogue-copy-v1"}});
    return counts;
  },{isolationLevel:"Serializable",timeout:30000,maxWait:5000});
  console.log(mode==="--preview"?"Preview only; no writes:":"Copy refinement complete:",result);
  console.log("Existing customized fields, identifiers, prices, relationships, request snapshots and consent records are preserved.");
}catch{console.error("Stopped safely at "+phase+". No credentials or private records printed.");process.exitCode=1;}
finally{if(db)await db.$disconnect();}
