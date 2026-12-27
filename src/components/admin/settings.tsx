"use client";
import {useCallback,useState,type FormEvent} from "react";
import {adminRequest,sendJson,str,type Row} from "@/lib/admin/api";
import {templateSchema,publishPolicySchema,purposes} from "@/server/requests/schemas";
import {t,type Locale} from "@/lib/admin/sections";
import {Panel,Notice,useLoad,useAction,Feedback,Empty} from "./common";
const purposeLabels={PUBLIC_CONTACT:["رسالة الزائر للأكاديمية","Visitor to academy"],REGISTRATION_FOLLOWUP:["متابعة التسجيل","Registration follow-up"],INQUIRY_FOLLOWUP:["متابعة الاستفسار","Inquiry follow-up"]} as const;
export function SettingsManager({locale,section}:{locale:Locale;section:"templates"|"privacy"}){
  const path="/api/admin/requests/"+section;
  const load=useCallback(()=>adminRequest<{items:Row[]}>(path),[path]);
  const result=useLoad(load,locale);const [saved,setSaved]=useState(false);const refresh=()=>{setSaved(true);result.refresh();};
  return <div className="ad-stack">{saved&&<p className="ad-success" role="status">{t(locale,"تم الحفظ بنجاح.","Saved successfully.")}</p>}<Notice locale={locale} {...result}/>{result.data&&(section==="templates"?
    <Templates locale={locale} items={result.data.items} refresh={refresh}/>:<Privacy locale={locale} items={result.data.items} refresh={refresh}/>)}</div>;
}
function Templates({locale,items,refresh}:{locale:Locale;items:Row[];refresh:()=>void}){
  const [purpose,setPurpose]=useState<typeof purposes[number]>("PUBLIC_CONTACT"),[language,setLanguage]=useState<Locale>(locale);
  const existing=items.find(x=>x.purpose===purpose&&x.locale===language);
  return <Panel><div className="ad-fields"><label>{t(locale,"نوع الرسالة","Message purpose")}<select value={purpose} onChange={e=>setPurpose(e.target.value as typeof purpose)}>{purposes.map(p=><option key={p} value={p}>{t(locale,purposeLabels[p][0],purposeLabels[p][1])}</option>)}</select></label><label>{t(locale,"لغة الرسالة","Message language")}<select value={language} onChange={e=>setLanguage(e.target.value as Locale)}><option value="ar">العربية</option><option value="en">English</option></select></label></div>
    <TemplateForm key={purpose+language} locale={locale} purpose={purpose} language={language} initial={str(existing?.content)} refresh={refresh}/>
  </Panel>;
}
function TemplateForm({locale,purpose,language,initial,refresh}:{locale:Locale;purpose:typeof purposes[number];language:Locale;initial:string;refresh:()=>void}){
  const [text,setText]=useState(initial),[approved,setApproved]=useState(false),[invalid,setInvalid]=useState(false);const action=useAction(locale);
  const tokens=purpose==="REGISTRATION_FOLLOWUP"?["studentName","grade","subject","course","stage"]:purpose==="INQUIRY_FOLLOWUP"?["name","topic"]:[];
  function submit(e:FormEvent){e.preventDefault();const parsed=templateSchema.safeParse({purpose,locale:language,content:text});setInvalid(!parsed.success);if(!parsed.success||!approved)return;
    void action.run(async()=>{await sendJson("/api/admin/requests/templates",parsed.data);refresh();});
  }
  return <form method="post" className="ad-stack ad-space" onSubmit={submit}><label>{t(locale,"نص الرسالة","Message text")}<textarea dir={language==="ar"?"rtl":"ltr"} required maxLength={1200} rows={7} value={text} onChange={e=>setText(e.target.value)}/></label>
    {!!tokens.length&&<><p className="ad-muted">{t(locale,"اضغطي على الحقل لإضافته إلى الرسالة.","Select a field to insert it into the message.")}</p><div className="ad-actions">{tokens.map(token=><button type="button" key={token} onClick={()=>setText(v=>(v+" {"+token+"}").slice(0,1200))}>{"{"+token+"}"}</button>)}</div></>}
    <p className="ad-muted">{t(locale,"تجهيز الرسالة لا يرسلها تلقائيًا. رسالة الزائر تختلف عن رسالة ترحيب الأكاديمية.","Prepared messages are not sent automatically. Visitor messages differ from the academy greeting.")}</p>
    <label className="ad-check"><input type="checkbox" checked={approved} onChange={e=>setApproved(e.target.checked)}/>{t(locale,"تم اعتماد النص من العميلة.","The client approved this message.")}</label>
    {invalid&&<p role="alert" className="ad-alert">{t(locale,"راجعي النص والحقول المسموح بها.","Review the message and allowed placeholders.")}</p>}<Feedback {...action}/><button className="ad-primary" disabled={action.busy||!approved}>{t(locale,"حفظ الرسالة","Save message")}</button></form>;
}
function Privacy({locale,items,refresh}:{locale:Locale;items:Row[];refresh:()=>void}){
  const action=useAction(locale);const [invalid,setInvalid]=useState(false),[approved,setApproved]=useState(false);
  function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();const values=new FormData(e.currentTarget);const v=(k:string)=>String(values.get(k)??"");const translation=(lng:string)=>({policyText:v(lng+"Policy"),guardianConsentText:v(lng+"Guardian"),adultConsentText:v(lng+"Adult")||null});
    const payload=publishPolicySchema.safeParse({version:v("version"),approved,translations:{ar:translation("ar"),en:translation("en")}});setInvalid(!payload.success);if(!payload.success)return;
    void action.run(async()=>{await sendJson("/api/admin/requests/privacy",payload.data);refresh();});
  }
  return <div className="ad-stack"><Panel><h2>{t(locale,"إصدارات الخصوصية","Privacy versions")}</h2>{items.length===0?<Empty locale={locale}/>:<div className="ad-stack">{items.map(item=><details className="ad-version" key={str(item.version)+str(item.locale)}><summary>{str(item.version)} · {str(item.locale)} · {str(item.publishedAt).slice(0,10)}</summary><p className="ad-pre">{str(item.policyText)}</p><p>{str(item.guardianConsentText)}</p><p>{str(item.adultConsentText)}</p></details>)}</div>}</Panel>
  <Panel><h2>{t(locale,"نشر إصدار جديد","Publish a new version")}</h2><p className="ad-muted">{t(locale,"النشر يفعّل الإصدار الجديد ويحتفظ بسجل الموافقات السابقة. أدخلي النص المعتمد باللغتين.","Publishing activates the new version and preserves past consent history. Enter approved text in both languages.")}</p>
  <form method="post" className="ad-stack" onSubmit={submit}><label>{t(locale,"رمز الإصدار","Version identifier")}<input name="version" maxLength={64} required placeholder="v1" pattern="[A-Za-z0-9_\-]+"/></label>
  {(["ar","en"] as const).map(lng=><fieldset className="ad-stack ad-version" key={lng}><legend>{lng==="ar"?"العربية":"English"}</legend><label>{t(locale,"سياسة الخصوصية","Privacy policy")}<textarea name={lng+"Policy"} dir={lng==="ar"?"rtl":"ltr"} required maxLength={12000} rows={8}/></label><label>{t(locale,"موافقة ولي الأمر","Guardian consent")}<textarea name={lng+"Guardian"} required maxLength={2000} rows={3}/></label><label>{t(locale,"موافقة الطالب البالغ (اختياري)","Adult learner consent (optional)")}<textarea name={lng+"Adult"} maxLength={2000} rows={3}/></label></fieldset>)}
  <label className="ad-check"><input type="checkbox" checked={approved} onChange={e=>setApproved(e.target.checked)}/>{t(locale,"أؤكد اعتماد النصين ونشر الإصدار.","I confirm approval of both texts and publication.")}</label>
  {invalid&&<p role="alert" className="ad-alert">{t(locale,"راجعي الحقول المطلوبة.","Check required fields.")}</p>}<Feedback {...action}/><button className="ad-primary" disabled={!approved||action.busy}>{t(locale,"نشر الإصدار","Publish version")}</button></form></Panel></div>;
}
