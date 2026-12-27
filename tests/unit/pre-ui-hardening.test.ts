import {afterEach,describe,expect,it,vi} from "vitest";
import {parseAcademyWhatsApp,academyWhatsAppPhone} from "@/server/config/academy";
import {parseOrigin,isIndexingEnabled} from "@/server/public/indexing";
import {courseMetadata,pageMetadata} from "@/server/public/metadata";
import {buildPayload,fields,initialValues} from "@/lib/admin/content-forms";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
const courseMock=vi.hoisted(()=>vi.fn());
vi.mock("@/server/content/public",()=>({listPublicCourses:courseMock}));
afterEach(()=>{vi.unstubAllEnvs();courseMock.mockReset();});
describe("release gates",()=>{
  it("accepts only a server-configured international WhatsApp number",()=>{
    expect(parseAcademyWhatsApp("+201012345678")).toBe("+201012345678");
    for(const value of [undefined,"01012345678","201012345678","+20 1012345678","https://wa.me/201012345678","+00000000"])expect(parseAcademyWhatsApp(value)).toBeNull();
    vi.stubEnv("ACADEMY_WHATSAPP_PHONE","+201012345678");expect(academyWhatsAppPhone()).toBe("+201012345678");
  });
  it("removes mutable WhatsApp from settings and drops legacy value",()=>{
    expect(fields.settings.some(f=>f.key==="whatsappPhone")).toBe(false);
    const v=initialValues("settings",{value:{academyNameAr:"اسم",academyNameEn:"Name",whatsappPhone:"+201012345678"}});
    const r=buildPayload("settings",v);expect(r.success).toBe(true);if(r.success)expect(r.data).toMatchObject({whatsappPhone:null});
  });
  it("requires HTTPS and explicit indexing approval",()=>{
    expect(isIndexingEnabled({APP_BASE_URL:"https://academy.example"})).toBe(false);
    expect(isIndexingEnabled({APP_BASE_URL:"http://localhost:3000",SITE_INDEXING_ENABLED:"true"})).toBe(false);
    expect(isIndexingEnabled({APP_BASE_URL:"https://academy.example",SITE_INDEXING_ENABLED:"true"})).toBe(true);
    expect(parseOrigin("https://user:pass@academy.example")).toBeNull();
    expect(parseOrigin("https://academy.example/x")).toBeNull();
  });
  it("preview blocks robots and returns empty sitemap without a DB read",async()=>{
    vi.stubEnv("APP_BASE_URL","http://localhost:3000");vi.stubEnv("SITE_INDEXING_ENABLED","false");
    expect(robots()).toEqual({rules:{userAgent:"*",disallow:"/"}});
    expect(await sitemap()).toEqual([]);expect(courseMock).not.toHaveBeenCalled();
    expect(pageMetadata("ar","home","Title").robots).toEqual({index:false,follow:false});
  });
  it("release excludes registration and publishes valid canonical alternates",async()=>{
    vi.stubEnv("APP_BASE_URL","https://academy.example");vi.stubEnv("SITE_INDEXING_ENABLED","true");
    courseMock.mockImplementation(async({locale})=>({total:1,items:[{slug:locale==="ar"?"رياضيات":"math",alternateSlugs:{ar:"رياضيات",en:"math"}}]}));
    expect(pageMetadata("ar","register","Register").robots).toEqual({index:false,follow:false});
    expect(courseMetadata("en",{title:"Math",description:null,slug:"math",alternateSlugs:{ar:"رياضيات",en:"math"}}).robots).toEqual({index:true,follow:true});
    const entries=await sitemap();expect(entries).toHaveLength(16);expect(entries.some(e=>e.url.endsWith("/register")||e.url.includes("/admin"))).toBe(false);
    expect(entries.some(e=>e.url.endsWith("/courses/math"))).toBe(true);
    expect(robots()).toHaveProperty("sitemap","https://academy.example/sitemap.xml");
  });
});
