// Local-only backup to a private directory outside Git; restore verification
// uses a disposable network-isolated container, never the working database.
import {readFileSync,writeFileSync,mkdirSync,existsSync,createReadStream,createWriteStream,renameSync,unlinkSync,statSync,realpathSync} from "node:fs";
import {join,resolve,dirname,basename} from "node:path";
import {homedir} from "node:os";
import {randomUUID,randomBytes,createHash} from "node:crypto";
import {spawn,spawnSync} from "node:child_process";
import {pipeline} from "node:stream/promises";
import {setTimeout as sleep} from "node:timers/promises";
import {parse} from "dotenv";
const mode=process.argv[2],folder=join(homedir(),".future-buds-backups");
const database="future_buds_dev",restoreDb="future_buds_restore";
let cleanupName=null,partial=null;
const sql="SELECT COUNT(*) FROM Registration; SELECT COUNT(*) FROM Inquiry; SELECT COUNT(*) FROM Course; SELECT COUNT(*) FROM Media; SELECT COUNT(*) FROM MediaPayload; SELECT COUNT(*) FROM admin_users; SELECT COUNT(*) FROM MediaPayload WHERE LOWER(SHA2(data,256)) <> LOWER(sha256);";
function docker(args,input){
  const r=spawnSync("docker",args,{input,timeout:180000,maxBuffer:1024*1024,windowsHide:true});
  if(r.status!==0)throw new Error("Docker operation failed");
  return r.stdout.toString().trim();
}
function counts(id,db){
  const result=docker(["exec",id,"sh","-c",'MYSQL_PWD="$MARIADB_ROOT_PASSWORD" exec mariadb -uroot --batch --skip-column-names "$1" -e "$2"',"--",db,sql]);
  const values=result.split(/\s+/).map(Number);
  if(values.length!==7||values.some(x=>!Number.isSafeInteger(x)||x<0)||values[6]!==0)throw new Error("Integrity query failed");
  return values;
}
async function hash(file){const h=createHash("sha256");for await(const chunk of createReadStream(file))h.update(chunk);return h.digest("hex");}
function child(args,stdio){
  const p=spawn("docker",args,{stdio,windowsHide:true});
  const done=new Promise((resolve,reject)=>{p.once("error",reject);p.once("close",code=>code===0?resolve():reject(new Error("Docker process failed")));});
  return {p,done};
}
try{
  if(!["backup","verify"].includes(mode))throw new Error("Usage");
  mkdirSync(folder,{recursive:true,mode:0o700});
  docker(["info","--format","{{.ServerVersion}}"]);
  if(mode==="backup"){
    const env=parse(readFileSync(".env")),url=new URL(env.DATABASE_URL);
    if(url.protocol!=="mysql:"||url.hostname!=="127.0.0.1"||url.port!=="3307"||url.pathname!=="/"+database||decodeURIComponent(url.username)!=="future_buds_app"||!url.password||url.search||url.hash)throw new Error("Not local");
    const id=docker(["compose","ps","-q","mariadb"]);
    if(!/^[a-f0-9]{12,64}$/.test(id))throw new Error("Unexpected container");
    const project=docker(["inspect","--format",'{{index .Config.Labels "com.docker.compose.project"}}',id]);
    const service=docker(["inspect","--format",'{{index .Config.Labels "com.docker.compose.service"}}',id]);
    if(project!=="future-buds-academy-mariadb-dev"||service!=="mariadb"||docker(["port",id,"3306/tcp"])!=="127.0.0.1:3307")throw new Error("Unexpected compose target");
    const before=counts(id,database);
    const name="future-buds-"+new Date().toISOString().replace(/[:.]/g,"-")+"-"+randomUUID().slice(0,8)+".sql",file=join(folder,name);
    partial=file+".partial";
    const {p,done}=child(["exec",id,"sh","-c",'MYSQL_PWD="$MARIADB_ROOT_PASSWORD" exec mariadb-dump -uroot --single-transaction --quick --hex-blob --skip-lock-tables "$1"',"--",database],["ignore","pipe","ignore"]);
    await Promise.all([pipeline(p.stdout,createWriteStream(partial,{flags:"wx",mode:0o600})),done]);
    if(JSON.stringify(counts(id,database))!==JSON.stringify(before))throw new Error("Source changed; stop app writes before backup");
    if(statSync(partial).size<1000)throw new Error("Unexpectedly small dump");
    const digest=await hash(partial);renameSync(partial,file);partial=null;
    writeFileSync(file+".json",JSON.stringify({format:1,sha256:digest,bytes:statSync(file).size,counts:before},null,2),{flag:"wx",mode:0o600});
    console.log("Backup created outside Git: "+file);
    console.log("Run: node scripts/backup-local.mjs verify \""+file+"\"");
  }else{
    if(!process.argv[3])throw new Error("Specify backup file");
    const file=realpathSync(resolve(process.argv[3]));
    if(dirname(file)!==realpathSync(folder)||!/^future-buds-[A-Za-z0-9-]+\.sql$/.test(basename(file))||!existsSync(file+".json"))throw new Error("Not an expected local backup");
    const m=JSON.parse(readFileSync(file+".json","utf8"));
    if(m.format!==1||m.bytes!==statSync(file).size||m.sha256!==await hash(file)||!Array.isArray(m.counts)||m.counts.length!==7)throw new Error("Backup checksum/manifest invalid");
    const name="future-buds-restore-"+randomUUID();
    docker(["run","--rm","-d","--network","none","--name",name,"-e","MARIADB_ROOT_PASSWORD="+randomBytes(24).toString("hex"),"-e","MARIADB_DATABASE="+restoreDb,"mariadb:11.8"]);cleanupName=name;
    let ready=false;
    for(let i=0;i<120;i++){try{docker(["exec",name,"healthcheck.sh","--connect","--innodb_initialized"]);ready=true;break;}catch{await sleep(1000);}}
    if(!ready)throw new Error("Restore container unavailable");
    const {p,done}=child(["exec","-i",name,"sh","-c",'MYSQL_PWD="$MARIADB_ROOT_PASSWORD" exec mariadb -uroot future_buds_restore'],["pipe","ignore","ignore"]);
    await Promise.all([pipeline(createReadStream(file),p.stdin),done]);
    if(JSON.stringify(counts(name,restoreDb))!==JSON.stringify(m.counts))throw new Error("Restored counts or media integrity differ");
    console.log("PASS: backup SHA-256, restored record counts, and image payload hashes verified in isolated container.");
  }
}catch{
  console.error("Backup/restore verification failed. No private data printed. Stop application writes and verify Docker, local configuration, and backup path.");
  process.exitCode=1;
}finally{
  if(partial&&existsSync(partial)){try{unlinkSync(partial);}catch{process.exitCode=1;}}
  if(cleanupName){try{docker(["rm","-f",cleanupName]);}catch{console.error("Cleanup required for isolated container: "+cleanupName);process.exitCode=1;}}
}
