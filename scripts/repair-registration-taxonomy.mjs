// Local-only add-missing taxonomy; no update/delete/reactivation or schema changes.
import {readFileSync,existsSync} from "node:fs";
import {parse} from "dotenv";
import {PrismaMariaDb} from "@prisma/adapter-mariadb";
const mode=process.argv[2];
const {stages}=JSON.parse(readFileSync(new URL("../content/academy-review.json",import.meta.url),"utf8"));
let db,phase="configuration";
try{
  if(!["--preview","--apply"].includes(mode)||process.argv.length!==3)throw new Error("Use --preview or --apply");
  const env=parse(readFileSync(".env"));
  if([".env.local",".env.production",".env.production.local"].some(f=>existsSync(f)))throw new Error("Resolve environment overrides first");
  if(["DATABASE_URL","APP_BASE_URL","DATABASE_TLS"].some(k=>process.env[k]!==undefined&&process.env[k]!==env[k]))throw new Error("Conflicting environment");
  const url=new URL(env.DATABASE_URL??"");
  if(url.protocol!=="mysql:"||url.hostname!=="127.0.0.1"||url.port!=="3307"||url.pathname!=="/future_buds_dev"||decodeURIComponent(url.username)!=="future_buds_app"||!url.password||url.search||url.hash||(env.DATABASE_TLS??"disabled")!=="disabled"||env.APP_BASE_URL!=="http://localhost:3000"||process.env.NODE_ENV==="production")throw new Error("Not local");
  const {PrismaClient}=await import("../src/generated/prisma/client.ts");
  db=new PrismaClient({adapter:new PrismaMariaDb({host:"127.0.0.1",port:3307,database:"future_buds_dev",user:"future_buds_app",password:decodeURIComponent(url.password),connectionLimit:1,connectTimeout:5000,timezone:"Z"})});
  phase="database engine";
  if(!String((await db.$queryRaw`SELECT VERSION() AS version`)[0]?.version).toLowerCase().includes("mariadb"))throw new Error("Wrong engine");
  phase="approved taxonomy";
  const counts=await db.$transaction(async tx=>{
    const result={missingStages:0,missingGrades:0,createdStages:0,createdGrades:0};
    const admins=mode==="--apply"?await tx.user.findMany({where:{isActive:true},select:{id:true},take:2}):[];
    if(mode==="--apply"&&admins.length!==1)throw new Error("Expected one active administrator");
    const resolve=async(model,scope,data)=>{
      const rows=await model.findMany({where:{...scope,OR:[{code:data.code},{nameAr:data.nameAr},{nameEn:data.nameEn}]},select:{id:true,code:true,active:true},take:2});
      if(rows.length>1||rows.length===1&&(rows[0].code!==data.code||!rows[0].active))throw new Error("Conflicting or inactive catalogue entry: "+data.code);
      return rows[0]??null;
    };
    for(const {grades,ageMin,ageMax,...stageData} of stages){
      void ageMin;void ageMax;
      let stage=await resolve(tx.educationStage,{},stageData);
      if(!stage){
        result.missingStages++;
        if(mode==="--apply"){stage=await tx.educationStage.create({data:stageData,select:{id:true,code:true,active:true}});result.createdStages++;}
        else{result.missingGrades+=grades.length;continue;}
      }
      for(const g of grades){
        const scope={stageId:stage.id};
        if(await resolve(tx.grade,scope,g))continue;
        result.missingGrades++;
        if(mode==="--apply"){await tx.grade.create({data:{...scope,...g}});result.createdGrades++;}
      }
    }
    if(result.createdStages+result.createdGrades)await tx.auditEvent.create({data:{actorId:admins[0].id,action:"FIXED_CONFIG_SEED",entityType:"academy-config",entityId:"registration-taxonomy-repair"}});
    return result;
  },{isolationLevel:"Serializable",timeout:30000,maxWait:5000});
  console.log(mode==="--preview"?"Preview only, no writes:":"Missing-only repair:",counts);
}catch{console.error("Stopped safely at "+phase+". Check local target and conflicts/inactive entries before continuing. No personal data printed.");process.exitCode=1;}
finally{if(db)await db.$disconnect();}
