// Run against the actual local production build; read-only, no real requests submitted.
import assert from "node:assert/strict";
const origin="http://localhost:3000";
let phase="startup";
const read=async(path,status=200)=>{
  phase=path;
  const start=performance.now();
  const r=await fetch(origin+path,{redirect:"manual",cache:"no-store",signal:AbortSignal.timeout(15000)});
  assert.equal(r.status,status);
  const body=await r.text();
  console.log("PASS",path,Math.round(performance.now()-start)+"ms",Buffer.byteLength(body)+" bytes");
  return {r,body};
};
try{
  await read("/api/ready");
  for(const locale of ["ar","en"]){
    for(const section of ["","/about","/courses","/teachers","/reviews","/contact","/privacy","/register"]){
      const {r,body}=await read("/"+locale+section);
      assert.match(body,new RegExp('<html[^>]*lang="'+locale+'"'));
      assert.match(body,/<title>[^<]+<\/title>/);
      assert.match(body,/name="description"/);
      assert.match(body,/name="robots"[^>]*content="noindex/);
      assert.match(body,/rel="canonical"/);
      assert.match(body,/hreflang="ar"/i);
      assert.match(body,/hreflang="en"/i);
      assert.equal(r.headers.get("x-content-type-options"),"nosniff");
      assert.equal(r.headers.get("x-frame-options"),"DENY");
      assert.equal(r.headers.get("referrer-policy"),"no-referrer");
      assert.match(r.headers.get("content-security-policy")??"",/default-src 'self'/);
      assert(!r.headers.has("x-powered-by"));
      if(section==="/register")assert.match(r.headers.get("cache-control")??"",/no-store/);
    }
    const {body}=await read("/"+locale+"/courses?q=synthetic-no-result");
    assert.match(body,/name="robots"[^>]*content="noindex/);
    const {body:courseBody}=await read("/api/public/content/courses?locale="+locale);
    const courses=JSON.parse(courseBody).items;
    if(courses.length){
      const {body:detail}=await read("/"+locale+"/courses/"+encodeURIComponent(courses[0].slug));
      assert.match(detail,/property="og:title"/);
      assert.match(detail,/property="og:description"/);
    }else console.log("REVIEW: no published courses for "+locale);
  }
  const robots=await read("/robots.txt");assert.match(robots.body,/Disallow:\s*\//);
  const sitemap=await read("/sitemap.xml");assert(!sitemap.body.includes("<loc>"));
  for(const locale of ["ar","en"]){
    const home=await read("/"+locale);assert.match(home.body,new RegExp('href="/'+locale+'/admin/login"'));
    const admin=await read("/"+locale+"/admin/login");assert.match(admin.body,/name="robots"[^>]*content="noindex/);
    assert.match(admin.r.headers.get("cache-control")??"",/no-store/);
  }
  for(const route of ["/api/admin/session","/api/admin/content/courses","/api/admin/requests/registrations","/api/admin/requests/inquiries","/api/admin/media"])await read(route,401);
  const asset=await fetch(origin+"/brand/arabic-regular.woff2",{signal:AbortSignal.timeout(10000)});
  assert.equal(asset.status,200);assert((await asset.arrayBuffer()).byteLength<150000);
  console.log("PASS: compressed font served");
  console.log("HTTP release smoke passed. Timings are local response measurements, not Lighthouse scores.");
}catch{console.error("FAIL at "+phase+". Check server, configuration and response status. No response body or personal data printed.");process.exitCode=1;}
