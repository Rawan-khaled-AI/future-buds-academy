import {readFileSync} from "node:fs";
const {stages:expected}=JSON.parse(readFileSync(new URL("../content/academy-review.json",import.meta.url),"utf8"));
let failed=false;
const actualByLocale={};
for(const locale of ["ar","en"]){
  try {
    const response=await fetch("http://localhost:3000/api/public/content/taxonomy?locale="+locale,{redirect:"error",cache:"no-store",signal:AbortSignal.timeout(15000)});
    if(!response.ok)throw new Error("HTTP "+response.status);
    const {stages}=await response.json();
    actualByLocale[locale]=stages;
    for(const e of expected){
      const matches=stages.filter(s=>s.code===e.code);
      if(matches.length!==1){console.error("FAIL",locale,e.code,"stage missing or duplicate");failed=true;continue;}
      const stage=matches[0];
      const missing=e.grades.filter(g=>stage.grades.filter(a=>a.code===g.code).length!==1);
      if(missing.length){console.error("FAIL",locale,e.code,"missing/duplicate grades:",missing.map(g=>g.code).join(", "));failed=true;}
      else console.log("PASS",locale,stage.name,stage.grades.map(g=>g.name).join(" | ")||"(no grade required)");
    }
  }catch(error){console.error("FAIL",locale,error instanceof Error?error.message:"unavailable");failed=true;}
}
if(actualByLocale.ar&&actualByLocale.en)for(const e of expected){
  const a=actualByLocale.ar.find(s=>s.code===e.code),b=actualByLocale.en.find(s=>s.code===e.code);
  if(a&&b&&(a.id!==b.id||e.grades.some(g=>a.grades.find(x=>x.code===g.code)?.id!==b.grades.find(x=>x.code===g.code)?.id))){console.error("FAIL",e.code,"locale ID mismatch");failed=true;}
}
if(failed){console.error("Review missing taxonomy in the local database. No data was changed.");process.exitCode=1;}
else console.log("PASS: all five approved stages and fourteen required KG/school grades are present in both languages.");
