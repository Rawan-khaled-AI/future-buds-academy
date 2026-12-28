"use client";
import {createContext,lazy,Suspense,useContext,useEffect,useRef,useState,type MouseEvent,type ReactNode} from "react";
import {path,registrationPath,text,type Course,type Locale,type Policy,type Taxonomy} from "@/lib/public/model";
// Keep the modal controller available immediately; load the actual forms
// only when a visitor opens one, not during the home page's initial paint.
const RegistrationForm=lazy(()=>import("../request-forms").then(m=>({default:m.RegistrationForm})));
const InquiryForm=lazy(()=>import("../request-forms").then(m=>({default:m.InquiryForm})));

type Target={kind:"registration"|"inquiry";course?:Course};
type Data={taxonomy:Taxonomy;policy:Policy|null;course:Course|null};
const ModalContext=createContext<((target:Target)=>void)|null>(null);
const fetchJson=async<T,>(url:string,signal:AbortSignal):Promise<T>=>{
  const r=await fetch(url,{cache:"no-store",credentials:"same-origin",redirect:"error",signal:AbortSignal.any([signal,AbortSignal.timeout(10000)])});
  if(!r.ok)throw new Error("Unavailable");
  return r.json() as Promise<T>;
};
export function RequestModalProvider({locale,children}:{locale:Locale;children:ReactNode}){
  const dialog=useRef<HTMLDialogElement>(null),active=useRef<AbortController|null>(null),locked=useRef<"busy"|"uncertain"|"idle">("idle"),opener=useRef<HTMLElement|null>(null);
  const [target,setTarget]=useState<Target|null>(null),[data,setData]=useState<Data|null>(null),[failed,setFailed]=useState(false),[version,setVersion]=useState(0),[lock,setLock]=useState<"busy"|"uncertain"|"idle">("idle");
  function open(next:Target){
    if(locked.current!=="idle")return;
    active.current?.abort();const controller=new AbortController();active.current=controller;
    if(!dialog.current?.open)opener.current=document.activeElement instanceof HTMLElement?document.activeElement:null;
    setTarget(next);setData(null);setFailed(false);setVersion(v=>v+1);
    if(!dialog.current?.open)dialog.current?.showModal();
    const signal=controller.signal,query="?locale="+locale;
    void Promise.all([
      fetchJson<{policy:Policy|null}>("/api/public/requests/privacy"+query,signal),
      next.kind==="registration"?fetchJson<Taxonomy>("/api/public/content/taxonomy"+query,signal):Promise.resolve({stages:[],subjects:[]}),
      next.course?fetchJson<{items:Course[]}>("/api/public/content/courses"+query+"&slug="+encodeURIComponent(next.course.slug),signal).then(r=>{if(!r.items[0]||r.items[0].id!==next.course?.id)throw new Error("Unavailable");return r.items[0];}):Promise.resolve(null)
    ]).then(([p,t,c])=>{if(!signal.aborted)setData({taxonomy:t,policy:p.policy,course:c});}).catch(()=>{if(!signal.aborted)setFailed(true);});
  }
  function onLock(value:"busy"|"uncertain"|"idle"){locked.current=value;setLock(value);}
  function close(){if(locked.current!=="idle")return;dialog.current?.close();}
  useEffect(()=>()=>active.current?.abort(),[]);
  return <ModalContext.Provider value={open}>{children}<dialog ref={dialog} className={target?.kind==="registration"?"request-dialog registration-dialog":"request-dialog"} aria-labelledby="request-title" onCancel={e=>{if(locked.current!=="idle")e.preventDefault();}} onClose={()=>{active.current?.abort();setTarget(null);setData(null);opener.current?.focus();}}>
    <div className="dialog-head"><h2 id="request-title">{target?.kind==="inquiry"?text(locale,"أرسل استفسارك","Send an inquiry"):text(locale,"طلب التسجيل","Registration request")}</h2><button type="button" className="icon-button" aria-label={text(locale,"إغلاق","Close")} disabled={lock!=="idle"} onClick={close}>×</button></div>
    {target&&!data&&!failed&&<p role="status">{text(locale,"جارٍ تحميل النموذج…","Loading form…")}</p>}
    {lock!=="idle"&&<p role="status">{text(locale,"يرجى انتظار نتيجة الإرسال أو إعادة محاولة الطلب قبل إغلاق النموذج.","Wait for the result or retry the request before closing the form.")}</p>}
    {lock==="uncertain"&&<button type="button" className="button outline" onClick={()=>{if(window.confirm(text(locale,"قد يكون الطلب محفوظًا بالفعل. تواصل مع الأكاديمية قبل تقديم طلب جديد. هل تريد إغلاق النموذج؟","Your request may already be saved. Contact the academy before submitting a new request. Close the form?"))){onLock("idle");dialog.current?.close();}}}>{text(locale,"إغلاق دون إعادة الإرسال","Close without retrying")}</button>}
    {failed&&target&&<div role="alert"><p>{text(locale,"تعذّر تحميل النموذج.","Unable to load the form.")}</p><button className="button outline" type="button" onClick={()=>open(target)}>{text(locale,"إعادة المحاولة","Retry")}</button></div>}
    {data&&target&&<Suspense fallback={<p role="status">{text(locale,"جارٍ تحميل النموذج…","Loading form…")}</p>}>{target.kind==="registration"?<RegistrationForm key={version} locale={locale} taxonomy={data.taxonomy} course={data.course} initialPolicy={data.policy} onLock={onLock}/>:<InquiryForm key={version} locale={locale} initialPolicy={data.policy} onLock={onLock}/>}</Suspense>}
  </dialog></ModalContext.Provider>;
}
export function RequestLink({locale,course,kind="registration",className="button primary",children}:{locale:Locale;course?:Course;kind?:Target["kind"];className?:string;children:ReactNode}){
  const open=useContext(ModalContext);
  const href=kind==="registration"?registrationPath(locale,course):path(locale,"contact")+"?inquiry=1#inquiry";
  function click(e:MouseEvent<HTMLAnchorElement>){
    if(!open||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;
    e.preventDefault();open({kind,course});
  }
  return <a href={href} className={className} onClick={click}>{children}</a>;
}
