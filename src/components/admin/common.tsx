"use client";
import {useEffect,useState,useCallback,type ReactNode} from "react";
import {AdminApiError,errorMessage} from "@/lib/admin/api";
import {t,type Locale} from "@/lib/admin/sections";
export function useLoad<T>(load:()=>Promise<T>,locale:Locale) {
  const [data,setData]=useState<T|null>(null),[loading,setLoading]=useState(true),[error,setError]=useState(""),[version,setVersion]=useState(0);
  const refresh=useCallback(()=>setVersion(v=>v+1),[]);
  useEffect(()=>{
    let active=true;
    // Microtask keeps setup purely scheduling; ignore stale results on navigation/reload.
    void Promise.resolve().then(async()=>{
      if(!active)return;setLoading(true);setError("");setData(null);
      try {const result=await load();if(active)setData(result);}
      catch(e){if(active){ if(e instanceof AdminApiError&&e.status===401){window.location.replace("/"+locale+"/admin/login");return;}setError(errorMessage(e,locale));}}
      finally{if(active)setLoading(false);}
    });
    return ()=>{active=false;};
  },[load,locale,version]);
  return {data,loading,error,refresh};
}
export function Notice({locale,loading,error,refresh}: {locale:Locale;loading:boolean;error:string;refresh?:()=>void}) {
  if(loading)return <p role="status" className="ad-muted ad-loading">{t(locale,"جارٍ التحميل…","Loading…")}</p>;
  return error?<div className="ad-alert" role="alert">{error}{refresh&&<button type="button" onClick={refresh}>{t(locale,"إعادة المحاولة","Retry")}</button>}</div>:null;
}
export function Pager({locale,page,total,limit,onChange}: {locale:Locale;page:number;total:number;limit:number;onChange:(page:number)=>void}) {
  const count=Math.max(1,Math.ceil(total/limit));
  return <div className="ad-pager"><span>{t(locale,"الإجمالي","Total")}: {total} · {page} / {count}</span><div>
    <button type="button" disabled={page<=1} onClick={()=>onChange(page-1)}>{t(locale,"السابق","Previous")}</button>
    <button type="button" disabled={page>=count||page>=1000} onClick={()=>onChange(page+1)}>{t(locale,"التالي","Next")}</button></div></div>;
}
export function Empty({locale}: {locale:Locale}) {return <div className="ad-empty">{t(locale,"لا توجد بيانات لعرضها حاليًا.","No records to display yet.")}</div>;}
export function Panel({children}: {children:ReactNode}){return <section className="ad-panel">{children}</section>;}
export function Status({value,locale}: {value:unknown;locale:Locale}){
  const labels:Record<string,[string,string]>={NEW:["جديد","New"],CONTACTED:["تم التواصل","Contacted"],DRAFT:["مسودة","Draft"],PUBLISHED:["منشور","Published"],ARCHIVED:["مؤرشف","Archived"],true:["مفعل","Active"],false:["غير مفعل","Inactive"]};
  const key=String(value),label=labels[key];
  return <span className={"ad-status ad-status-"+key.toLowerCase()}>{label?t(locale,...label):key}</span>;
}
export function useAction(locale:Locale){
  const [busy,setBusy]=useState(false),[error,setError]=useState(""),[success,setSuccess]=useState("");
  async function run(task:()=>Promise<void>,message?:string){if(busy)return;setBusy(true);setError("");setSuccess("");try{await task();setSuccess(message??t(locale,"تم الحفظ بنجاح.","Saved successfully."));}
    catch(e){if(e instanceof AdminApiError&&e.status===401){window.location.replace("/"+locale+"/admin/login");return;}setError(errorMessage(e,locale));}finally{setBusy(false);}}
  return {busy,error,success,run};
}
export function Feedback({error,success}: {error:string;success:string}){return <>{error&&<p role="alert" className="ad-alert">{error}</p>}{success&&<p role="status" className="ad-success">{success}</p>}</>;}
