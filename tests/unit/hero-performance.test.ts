import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {describe,expect,it} from "vitest";
import {Hero} from "@/components/public/home/sections";

describe("first-screen content",()=>{
  it.each([
    {locale:"ar" as const,heading:"تأسيس ومتابعة لجميع المراحل",text:"شرح مبسّط ومتابعة فردية لكل طالب."},
    {locale:"en" as const,heading:"Foundation and support for every stage",text:"Clear explanations and individual support for every student."},
  ])("renders the LCP description directly while retaining heading animation ($locale)",({locale,heading,text})=>{
    const html=renderToStaticMarkup(createElement(Hero,{locale,hero:{blockKey:"hero",heading,text,images:[]},name:"Future Buds Academy",whatsapp:"https://wa.me/201234567890"}));
    expect(html).toContain('<p class="hero-desc">'+text+'</p>');
    expect(html.match(/class="word-line word-line-quick"/g)).toHaveLength(2);
    expect(html).toContain('href="/'+locale+'/register"');
    expect(html).toContain('href="/'+locale+'/courses"');
    expect(html).toContain('href="https://wa.me/201234567890"');
    expect(html).toContain('fetchPriority="high"');
  });
  it("escapes administrator-supplied descriptions as text",()=>{
    const html=renderToStaticMarkup(createElement(Hero,{locale:"en",name:"Academy",hero:{blockKey:"hero",heading:"Academy",text:"<script>alert(1)</script>",images:[]},whatsapp:null}));
    expect(html).toContain('<p class="hero-desc">&lt;script&gt;alert(1)&lt;/script&gt;</p>');
  });
});
