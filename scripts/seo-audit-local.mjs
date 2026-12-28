// Read-only HTTP audit against the explicit loopback SEO audit mode.
import assert from "node:assert/strict";
const origin="http://localhost:3000";
let phase="startup";
async function read(path,status=200){
  phase=path;
  const response=await fetch(origin+path,{redirect:"manual",cache:"no-store",signal:AbortSignal.timeout(15000)});
  assert.equal(response.status,status);
  return {response,body:await response.text()};
}
function indexable({response,body}){
  assert.match(body,/name="robots"[^>]*content="index, follow"/);
  assert(!/noindex/i.test(response.headers.get("x-robots-tag")??""));
}
function privatePage({response,body}){
  assert.match(body,/name="robots"[^>]*content="noindex/);
  assert.match(response.headers.get("x-robots-tag")??"",/noindex/);
  assert.match(response.headers.get("cache-control")??"",/no-store/);
}
try{
  for(const locale of ["ar","en"]){
    for(const section of ["","/about","/courses","/teachers","/reviews","/contact","/privacy"]){
      const page=await read("/"+locale+section);
      indexable(page);
      assert.match(page.body,/rel="canonical"/);
      console.log("PASS: public SEO",phase);
    }
    privatePage(await read("/"+locale+"/register"));
    privatePage(await read("/"+locale+"/admin/login"));
    const filtered=await read("/"+locale+"/courses?q=synthetic-seo-audit");
    assert.match(filtered.body,/name="robots"[^>]*content="noindex/);
  }
  const rules=await read("/robots.txt");
  assert(!/^Disallow:\s*\/\s*$/m.test(rules.body));
  for(const path of ["/ar/admin","/en/admin","/ar/register","/en/register","/api/"])assert(rules.body.includes("Disallow: "+path));
  const sitemap=await read("/sitemap.xml");
  for(const locale of ["ar","en"])assert(sitemap.body.includes("<loc>"+origin+"/"+locale+"</loc>"));
  assert(!/<loc>[^<]*\/(admin|register)(?:\/|<)/.test(sitemap.body));
  await read("/api/admin/session",401);
  console.log("PASS: local SEO audit, sitemap and protected routes.");
}catch{
  console.error("FAIL at "+phase+". Check that the local audit server is running. No response bodies or personal data printed.");
  process.exitCode=1;
}
