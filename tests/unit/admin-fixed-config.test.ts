import {afterEach,describe,expect,it,vi} from "vitest";
import {readFileSync} from "node:fs";
import {isSection} from "@/lib/admin/sections";
import {isFixedPage,isFixedTaxonomy,isFixedRequestConfig} from "@/lib/admin/edit-policy";
import {publishPolicySchema} from "@/server/requests/schemas";

const mocks=vi.hoisted(()=>({findFirst:vi.fn(),tx:vi.fn()}));
vi.mock("@/server/database/client",()=>({getDatabase:()=>({privacyPolicyVersion:{findFirst:mocks.findFirst},$transaction:mocks.tx})}));
import {currentPrivacy} from "@/server/requests/public";
import {saveAdminContent} from "@/server/content/admin";

afterEach(()=>{vi.unstubAllEnvs();vi.clearAllMocks();});
describe("fixed academy configuration",()=>{
  it("removes technical configuration from admin navigation while retaining working sections",()=>{
    for(const section of ["stages","grades","templates","privacy"]){expect(isSection(section)).toBe(false);}
    for(const section of ["courses","teachers","subjects","registrations","inquiries","reviews","pages","media","settings","socials"]){expect(isSection(section)).toBe(true);}
    expect(isFixedPage("about","vision")).toBe(true);
    expect(isFixedPage("about","mission")).toBe(true);
    expect(isFixedPage("about","goals")).toBe(true);
    expect(isFixedPage("home","hero")).toBe(false);
    expect(isFixedTaxonomy("subjects")).toBe(false);
    expect(isFixedRequestConfig("templates")).toBe(true);
  });
  it("denies direct taxonomy mutation without opening a transaction",async()=>{
    for(const resource of ["stages","grades"] as const){
      await expect(saveAdminContent("admin",resource,undefined,{})).rejects.toMatchObject({code:"FORBIDDEN"});
    }
    expect(mocks.tx).not.toHaveBeenCalled();
  });
  it("denies changing fixed about text within service",async()=>{
    mocks.tx.mockImplementation(async callback=>callback({}));
    await expect(saveAdminContent("admin","pages",undefined,{pageKey:"about",blockKey:"vision",enabled:true,translations:{ar:{heading:"رؤية"},en:{heading:"Vision"}}})).rejects.toMatchObject({code:"FORBIDDEN"});
  });
  it("accepts the exact questionnaire preview format without inventing adult consent",()=>{
    const data=JSON.parse(readFileSync("content/academy-privacy-preview.json","utf8"));
    expect(publishPolicySchema.safeParse(data).success).toBe(true);
    expect(data.version).toBe("local-preview-v1");
    expect(data.translations.ar.adultConsentText).toBeNull();
    expect(data.translations.en.adultConsentText).toBeNull();
  });
  it("excludes local preview notice in production and if app origin is missing",async()=>{
    for(const url of ["https://academy.example",""]){
      vi.stubEnv("APP_BASE_URL",url);
      await currentPrivacy("ar");
      expect(mocks.findFirst).toHaveBeenLastCalledWith(expect.objectContaining({where:{locale:"ar",publishedAt:{not:null},version:{not:{startsWith:"local-preview-"}}}}));
    }
  });
  it("makes local preview notice available on local HTTP only",async()=>{
    vi.stubEnv("APP_BASE_URL","http://localhost:3000");
    await currentPrivacy("ar");
    expect(mocks.findFirst).toHaveBeenLastCalledWith(expect.objectContaining({where:{locale:"ar",publishedAt:{not:null}}}));
  });
});
