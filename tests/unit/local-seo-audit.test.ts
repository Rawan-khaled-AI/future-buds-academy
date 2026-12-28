import {afterEach,describe,expect,it,vi} from "vitest";
import {isLocalSeoAuditEnabled,publicRelease} from "@/server/public/indexing";
import {courseMetadata,pageMetadata} from "@/server/public/metadata";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
const courses=vi.hoisted(()=>vi.fn(async()=>({total:0,items:[]})));
vi.mock("@/server/content/public",()=>({listPublicCourses:courses}));
afterEach(()=>{vi.unstubAllEnvs();courses.mockClear();});
describe("explicit loopback SEO audit",()=>{
  it("requires an explicit flag and the exact local origin",()=>{
    expect(isLocalSeoAuditEnabled({APP_BASE_URL:"http://localhost:3000"})).toBe(false);
    for(const origin of ["https://academy.example","https://localhost:3000","http://localhost:3001","http://127.0.0.1:3000","http://localhost:3000/path","http://localhost:3000/?query=1"]){
      expect(isLocalSeoAuditEnabled({APP_BASE_URL:origin,SITE_LOCAL_SEO_AUDIT:"true"})).toBe(false);
    }
    expect(isLocalSeoAuditEnabled({APP_BASE_URL:"http://localhost:3000",SITE_LOCAL_SEO_AUDIT:"true"})).toBe(true);
  });
  it("allows public metadata and sitemap only during the explicit local audit",async()=>{
    vi.stubEnv("APP_BASE_URL","http://localhost:3000");
    vi.stubEnv("SITE_INDEXING_ENABLED","false");
    vi.stubEnv("SITE_LOCAL_SEO_AUDIT","true");
    for(const locale of ["ar","en"] as const){
      expect(pageMetadata(locale,"home","Home").robots).toEqual({index:true,follow:true});
      expect(pageMetadata(locale,"register","Register").robots).toEqual({index:false,follow:false});
      expect(pageMetadata(locale,"courses","Filtered",null,true).robots).toEqual({index:false,follow:false});
    }
    expect(courseMetadata("en",{title:"Math",description:null,slug:"math",alternateSlugs:{en:"math"}}).robots).toEqual({index:true,follow:true});
    expect(robots()).toMatchObject({rules:{disallow:["/ar/admin","/en/admin","/api/","/ar/register","/en/register"]},sitemap:"http://localhost:3000/sitemap.xml"});
    const entries=await sitemap();
    expect(entries).toHaveLength(14);
    expect(entries.every(e=>!e.url.includes("/admin")&&!e.url.includes("/register"))).toBe(true);
    vi.stubEnv("SITE_LOCAL_SEO_AUDIT","false");
    expect(publicRelease().indexing).toBe(false);
    expect(await sitemap()).toEqual([]);
  });
  it("cannot override the public HTTPS release gate",()=>{
    vi.stubEnv("APP_BASE_URL","https://academy.example");
    vi.stubEnv("SITE_LOCAL_SEO_AUDIT","true");
    vi.stubEnv("SITE_INDEXING_ENABLED","false");
    expect(publicRelease().indexing).toBe(false);
    vi.stubEnv("SITE_INDEXING_ENABLED","true");
    expect(publicRelease().indexing).toBe(true);
  });
});
