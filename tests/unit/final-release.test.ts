import {afterEach,describe,expect,it,vi} from "vitest";
import {readFileSync} from "node:fs";
import {courseMetadata,pageMetadata} from "@/server/public/metadata";
import {organizationData,safeJsonLd} from "@/server/public/structured-data";
afterEach(()=>vi.unstubAllEnvs());
describe("final release SEO and copy",()=>{
  it("adds localized descriptions, OG, Twitter and approved origin canonicals",()=>{
    vi.stubEnv("APP_BASE_URL","https://academy.example");vi.stubEnv("SITE_INDEXING_ENABLED","true");
    const p=pageMetadata("ar","courses","الكورسات");
    expect(p.description).toContain("براعم المستقبل");
    expect(p.alternates).toMatchObject({canonical:"https://academy.example/ar/courses",languages:{"x-default":"https://academy.example/ar/courses",en:"https://academy.example/en/courses"}});
    expect(p.openGraph).toMatchObject({url:"https://academy.example/ar/courses",images:[{url:"https://academy.example/brand/social-preview.jpg",width:1200,height:630}]});
    expect(p.twitter).toMatchObject({card:"summary_large_image"});
    expect(pageMetadata("ar","courses","Title",null,true).robots).toEqual({index:false,follow:false});
    expect(pageMetadata("en","register","Register").robots).toEqual({index:false,follow:false});
  });
  it("supplies a useful description for courses without copy without inventing price or rating",()=>{
    const p=courseMetadata("en",{title:"Math",description:null,slug:"math",alternateSlugs:{ar:"math",en:"math"}});
    expect(p.description).toContain("Math");expect(p.title).toContain("Future Buds Academy");
  });
  it("only emits actual organization information on the approved release and escapes script breakout",()=>{
    vi.stubEnv("APP_BASE_URL","https://academy.example");vi.stubEnv("SITE_INDEXING_ENABLED","false");
    expect(organizationData("ar","Academy",[])).toBeNull();
    vi.stubEnv("SITE_INDEXING_ENABLED","true");
    expect(organizationData("en","Academy",[])).toMatchObject({"@type":"EducationalOrganization",name:"Academy",sameAs:[]});
    const value={name:"</script><script>alert(1)</script>"};
    expect(safeJsonLd(value)).not.toContain("<");
    expect(JSON.parse(safeJsonLd(value))).toEqual(value);
  });
  it("keeps the reviewed catalogue plan idempotent and scoped to real seed fields",()=>{
    const source=JSON.parse(readFileSync("content/academy-review.json","utf8"));
    const plan=JSON.parse(readFileSync("content/catalogue-copy-refinement.json","utf8")) as {kind:string;key:string;field:string;before:string;after:string}[];
    expect(plan.length).toBeGreaterThan(0);
    const keys=new Set<string>();
    for(const change of plan){
      const key=change.kind+":"+change.key+":"+change.field;expect(keys.has(key)).toBe(false);keys.add(key);
      expect(change.before).not.toBe(change.after);
      const record=change.kind==="course"?source.courses.find((c:{slug:string})=>c.slug===change.key):change.kind==="stage"?source.stages.find((s:{code:string})=>s.code===change.key):change.kind==="subject"?source.subjects.find((s:{code:string})=>s.code===change.key):source.stages.find((s:{code:string})=>s.code===change.key.split(":")[0]).grades.find((g:{code:string})=>g.code===change.key.split(":")[1]);
      expect(change.kind==="course"&&change.field!=="titleAr"?record.details.ar[change.field]:record[change.field]).toBe(change.after);
    }
    expect(JSON.stringify(source.subjects)).not.toContain("الساينس");
    expect(JSON.stringify(source.subjects)).not.toContain("الماس");
  });
});
