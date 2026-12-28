"use client";

import {useRef,useState} from "react";
import {sendJson,whatsappUrl,errorMessage,AdminApiError} from "@/lib/admin/api";
import {t,type Locale} from "@/lib/admin/sections";

export function WhatsAppContact({locale,resource,id,phone}:{locale:Locale;resource:"registrations"|"inquiries";id:string;phone:string}){
  const [busy,setBusy]=useState(false),[feedback,setFeedback]=useState(""),[fallback,setFallback]=useState<string|null>(null);
  const inFlight=useRef(false);
  const valid=/^\+[1-9]\d{7,14}$/.test(phone);
  async function open(){
    if(!valid||inFlight.current)return;
    inFlight.current=true;setBusy(true);setFeedback("");setFallback(null);
    // Reserve a tab during the actual gesture so ordinary popup blocking does not
    // turn this back into a two-step action. Never navigate an unvalidated URL.
    let popup:Window|null=null;
    try{
      popup=window.open("about:blank","_blank");
      if(popup)popup.opener=null;
      const result=await sendJson<{url:unknown}>("/api/admin/requests/"+resource,{action:"whatsapp",id});
      const url=whatsappUrl(result.url);
      if(!url){popup?.close();setFeedback(t(locale,"لا يوجد قالب رسالة معتمد أو رقم واتساب صالح.","No approved message template or valid WhatsApp number."));return;}
      if(popup&&!popup.closed)popup.location.replace(url);
      else setFallback(url);
    }catch(err){
      popup?.close();
      if(err instanceof AdminApiError&&err.status===401){window.location.replace("/"+locale+"/admin/login");return;}
      setFeedback(errorMessage(err,locale));
    }finally{inFlight.current=false;setBusy(false);}
  }
  return <div className="ad-whatsapp-control">
    <button type="button" className="ad-whatsapp" disabled={!valid||busy} onClick={()=>void open()} title={!valid?t(locale,"لا يوجد رقم واتساب صالح","No valid WhatsApp number"):undefined}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20.7 11.9a8.7 8.7 0 0 1-12.9 7.6L3 21l1.4-4.7a8.7 8.7 0 1 1 16.3-4.4Z"/><path d="M8 7.5c-.5 0-1 .6-1 1.4 0 2.8 4 6.8 6.8 6.8.8 0 1.4-.5 1.4-1l-2.4-1.4-.9.8c-1.2-.6-2.1-1.5-2.8-2.8l.8-.9L8.5 8Z"/></svg>
      {busy?t(locale,"جارٍ الفتح…","Opening…"):t(locale,"تواصل واتساب","WhatsApp")}
    </button>
    {feedback&&<p role="alert" className="ad-whatsapp-feedback">{feedback}</p>}
    {fallback&&<a className="ad-button ad-whatsapp" href={fallback} target="_blank" rel="noopener noreferrer">{t(locale,"فتح واتساب (تم حظر النافذة)","Open WhatsApp (popup blocked)")}</a>}
  </div>;
}
