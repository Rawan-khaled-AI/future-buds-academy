import { readFileSync, existsSync } from "node:fs";
import {parse} from "dotenv";
const mode=process.argv[2];
if(!["local","production"].includes(mode)){console.error("Usage: node scripts/check-release-config.mjs local|production");process.exit(1);}
let env;
try {
  env=mode==="local"?parse(readFileSync(".env")):{...process.env};
} catch {console.error("Missing local .env file.");process.exit(1);}
const problems=[];
const check=(ok,message)=>{if(!ok)problems.push(message);};
const [major,minor]=process.versions.node.split(".").map(Number);
check(major===24&&minor>=24,"Node >=24.24.0 <25 required by project baseline; check actual hosting version.");
check(/^\+[1-9]\d{7,14}$/.test(env.ACADEMY_WHATSAPP_PHONE??""),"ACADEMY_WHATSAPP_PHONE must be international format, including +.");
check(["true","false",undefined].includes(env.SITE_INDEXING_ENABLED),"SITE_INDEXING_ENABLED must be true or false (defaults false).");
check(/^[a-f0-9]{64}$/i.test(env.BETTER_AUTH_SECRET??""),"BETTER_AUTH_SECRET is missing or invalid.");
check(/^[a-f0-9]{64}$/i.test(env.AUTH_RATE_LIMIT_SECRET??""),"AUTH_RATE_LIMIT_SECRET is missing or invalid.");
check(env.BETTER_AUTH_SECRET?.toLowerCase()!==env.AUTH_RATE_LIMIT_SECRET?.toLowerCase(),"Auth secrets must be distinct.");
try {
  const u=new URL(env.APP_BASE_URL??"");
  check(!u.username&&!u.password&&u.pathname==="/"&&!u.search&&!u.hash,"APP_BASE_URL must be a bare origin.");
  check(mode==="local"?u.origin==="http://localhost:3000":u.protocol==="https:"&&!["localhost","127.0.0.1"].includes(u.hostname),"APP_BASE_URL does not match the requested mode.");
} catch {problems.push("Invalid APP_BASE_URL.");}
try {
  const url=new URL(env.DATABASE_URL??"");
  const user=decodeURIComponent(url.username),password=decodeURIComponent(url.password),database=decodeURIComponent(url.pathname.slice(1));
  check(url.protocol==="mysql:"&&!!user&&!!password&&!url.search&&!url.hash&&/^[A-Za-z0-9_-]{1,64}$/.test(database),"Invalid DATABASE_URL.");
  check(["disabled","required",undefined].includes(env.DATABASE_TLS),"Invalid DATABASE_TLS.");
  if(mode==="local")check(url.hostname==="127.0.0.1"&&url.port==="3307"&&database==="future_buds_dev"&&user==="future_buds_app","Unexpected local DB target.");
  else {
    check(database!=="future_buds_dev"&&database!=="future_buds_shadow","Production must not use the local database name.");
    check(["localhost","127.0.0.1"].includes(url.hostname)||env.DATABASE_TLS==="required","Remote production database requires verified TLS.");
    check(!env.SHADOW_DATABASE_URL,"Shadow database must not be configured in production.");
  }
} catch {problems.push("Invalid DATABASE_URL.");}
if(mode==="local"&&env.SITE_INDEXING_ENABLED==="true")problems.push("Keep indexing disabled locally.");
if(mode==="local"&&[".env.local",".env.production.local",".env.production"].some(p=>existsSync(p)))problems.push("Separate Next.js env override files exist; reconcile/remove them privately before verifying .env.");
if(problems.length){for(const p of problems)console.error("FAIL: "+p);process.exitCode=1;}else console.log("Configuration checks passed ("+mode+"). No credentials or phone number printed.");
