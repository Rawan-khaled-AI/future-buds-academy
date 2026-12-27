import {afterEach,describe,expect,it,vi} from "vitest";
const mocks=vi.hoisted(()=>({template:vi.fn(),contact:vi.fn(),socials:vi.fn()}));
vi.mock("@/server/database/client",()=>({getDatabase:()=>({messageTemplate:{findUnique:mocks.template},siteSetting:{findUnique:mocks.contact},socialLink:{findMany:mocks.socials}})}));
import {publicWhatsApp} from "@/server/requests/public";
import {getPublicContact} from "@/server/content/public";
afterEach(()=>{vi.unstubAllEnvs();vi.clearAllMocks();});
describe("official WhatsApp source of truth",()=>{
  it("never uses a stored or legacy phone when env is missing",async()=>{
    vi.stubEnv("ACADEMY_WHATSAPP_PHONE","");
    mocks.contact.mockResolvedValue({value:{academyNameAr:"اسم",academyNameEn:"Name",whatsappPhone:"+12025550124",officialPhone:null,email:null,hours:{ar:null,en:null}}});
    mocks.socials.mockResolvedValue([]);
    expect((await getPublicContact("en")).contact?.whatsapp).toBeNull();
    expect(await publicWhatsApp("en")).toEqual({url:null});expect(mocks.template).not.toHaveBeenCalled();
  });
  it("uses fixed number and only approved valid template, independent of legacy settings",async()=>{
    vi.stubEnv("ACADEMY_WHATSAPP_PHONE","+12025550123");
    mocks.template.mockResolvedValue({content:"Hello academy"});
    const value=await publicWhatsApp("en");expect(value.url).toBe("https://wa.me/12025550123?text=Hello%20academy");
    mocks.template.mockResolvedValue({content:"{studentName}"});expect(await publicWhatsApp("en")).toEqual({url:null});
  });
});
