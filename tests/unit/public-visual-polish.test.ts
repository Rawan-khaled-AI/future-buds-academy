import {createElement,type ReactNode} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {describe,expect,it,vi} from "vitest";
import {SocialLinks} from "@/components/public/layout/social-links";
import {StageTicker} from "@/components/public/home/stages";
import {RegistrationForm,InquiryForm} from "@/components/public/request-forms";
import type {Policy,Taxonomy} from "@/lib/public/model";
vi.mock("@/components/motion/scene",()=>({
  Reveal:({children,className}:{children:ReactNode;className:string})=>createElement("div",{className},children),
}));
const taxonomy:Taxonomy={stages:[{id:"s1",code:"foundation",name:"KG",grades:[]},{id:"s2",code:"primary",name:"Primary",grades:[]}],subjects:[]};
const policy:Policy={locale:"en",version:"test-v1",policyText:"Full notice.\nAnother paragraph.",guardianConsentText:"Original guardian consent",adultConsentText:null};
describe("visual polish keeps public behavior",()=>{
  it("renders unique stage filters with a focus-only accessible motion action",()=>{
    for(const locale of ["ar","en"] as const){
      const html=renderToStaticMarkup(createElement(StageTicker,{locale,stages:taxonomy.stages}));
      expect(html).toContain('/'+locale+'/courses?stageId=s1');
      expect(html).toContain('/'+locale+'/courses?stageId=s2');
      expect(html).not.toContain("ticker-pause");
      expect(html).toContain("ticker-motion-accessible");
      expect(html).not.toContain("Ⅱ");
      expect(html.match(/stageId=s1/g)).toHaveLength(1);
    }
  });
  it("colors provided contact channels without changing their destinations",()=>{
    const html=renderToStaticMarkup(createElement(SocialLinks,{locale:"en",whatsapp:"https://wa.me/201234567890?text=Hello",contact:{phone:"+201234567890",email:"example@example.invalid"},socials:[{platform:"facebook",url:"https://facebook.com/example"},{platform:"instagram",url:"https://instagram.com/example"}]}));
    for(const platform of ["whatsapp","facebook","instagram","phone","email"])expect(html).toContain('data-platform="'+platform+'"');
    expect(html).toContain('href="https://wa.me/201234567890?text=Hello"');
    expect(html).toContain('href="tel:+201234567890"');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(renderToStaticMarkup(createElement(SocialLinks,{locale:"ar"}))).toBe("");
  });
  it("keeps the complete exact policy in a collapsed disclosure and preserves required consent",()=>{
    const html=renderToStaticMarkup(createElement(RegistrationForm,{locale:"en",taxonomy,course:null,initialPolicy:policy}));
    expect(html).toContain('<details class="fp-privacy-notice">');
    expect(html).toContain(policy.policyText);
    expect(html).toContain(policy.guardianConsentText);
    expect(html).toContain('href="/en/privacy" target="_blank" rel="noopener noreferrer"');
    expect(html).toMatch(/<input[^>]+type="checkbox"[^>]+required/);
    expect(html).toMatch(/<button[^>]+type="submit"[^>]+disabled/);
    const inquiry=renderToStaticMarkup(createElement(InquiryForm,{locale:"en",initialPolicy:policy}));
    expect(inquiry).toContain(policy.policyText);
    expect(inquiry).toContain('class="fp-privacy-notice"');
  });
});

describe("responsive visual regression guards",()=>{
  it("does not retain an RTL directional translation on a revealed element",async()=>{
    const {readFileSync}=await import("node:fs");
    const css=readFileSync("src/app/[locale]/(public)/public-integration.css","utf8");
    expect(css).not.toMatch(/\[dir=rtl\] \.fp-shell \.motion-pending\[data-direction=/);
    expect(css).toContain('.motion-pending:not(.in):not(:focus-within)[data-direction=start]');
    expect(css).toContain('.motion-pending.in,.fp-shell .motion-pending:focus-within{opacity:1;transform:none}');
    expect(css).toContain('grid-template-columns:minmax(0,1fr)');
    expect(css).toContain('[data-direction=start]{transform:translate3d(-12px,12px,0)}');
    expect(css).toContain('[data-direction=end]{transform:translate3d(12px,12px,0)}');
    for(const file of ["src/components/public/home/sections.tsx","src/components/public/primitives.tsx"]){
      expect(readFileSync(file,"utf8")).toContain('i%2===0?"start":"end"');
    }
  });
  it("keeps registration and inquiry controls in the CTA, not a duplicate home contact section",async()=>{
    const {readFileSync}=await import("node:fs");
    const home=readFileSync("src/app/[locale]/(public)/page.tsx","utf8");
    expect(home.match(/<ContactCTA /g)).toHaveLength(1);
    expect(home).not.toContain('className="section shell contact-details"');
  });
});


describe("visible motion choreography",()=>{
  it("uses stable alternating mobile card alignment and viewport-driven text motion",async()=>{
    const {readFileSync}=await import("node:fs");
    const css=readFileSync("src/app/[locale]/(public)/public-integration.css","utf8");
    const scene=readFileSync("src/components/motion/scene.tsx","utf8");
    expect(css).toContain("width:calc(100% - 26px);justify-self:start");
    expect(css).toContain(".value-card:nth-child(even){justify-self:end}");
    expect(css).toContain(".word-line.words-active .word");
    expect(css).toContain(".reveal.motion-entered");
    expect(scene).toContain('element.classList.add("words-active")');
    expect(scene).toContain('intro?.hasAttribute("open")');
    expect(scene).toContain('element.classList.add("motion-entered")');
  });
  it("retains continuous motion with a focus-only pause control and non-shrinking stage cards",async()=>{
    const {readFileSync}=await import("node:fs");
    const script=readFileSync("src/components/public/home/stages.tsx","utf8");
    const css=readFileSync("src/app/[locale]/(public)/public-integration.css","utf8");
    expect(script).toContain("TICKER_SPEED=52");
    expect(script).toContain("advanceTicker(position,direction,extent()");
    expect(script).not.toContain("TICKER_DURATION_MS");
    expect(css).toContain(".ticker-motion-accessible:focus-visible");
    expect(css).toContain("clip-path:inset(50%)");
    expect(script).toContain("touchPaused");
    expect(script).not.toContain("تثبيت الشريط");
    expect(script).toContain("prefers-reduced-motion: reduce");
    expect(css).toContain("flex:0 0 auto;width:clamp(220px,24vw,330px)");
  });
});
