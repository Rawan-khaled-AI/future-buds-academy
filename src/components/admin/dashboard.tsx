"use client";
import {useCallback,useEffect,useState} from "react";
import {ThemeSwitcher} from "@/components/shared/theme-switcher";
import {adminRequest,sendJson,AdminApiError} from "@/lib/admin/api";
import {groups,sectionTitle,t,type Locale,type Section} from "@/lib/admin/sections";
import {Notice,Panel,useLoad,useAction,Feedback} from "./common";
import {Requests} from "./requests";
import {ContentManager} from "./content";
import {MediaManager} from "./media";
import {SettingsManager} from "./settings";

function Overview({locale}: {locale:Locale}){
  const load=useCallback(()=>adminRequest<{registrations:number;newRegistrations:number;inquiries:number;newInquiries:number}>("/api/admin/requests/overview"),[]);
  const result=useLoad(load,locale);
  const metrics=[["registrations","طلبات التسجيل","Registrations","registrations"],["newRegistrations","طلبات جديدة","New registrations","registrations"],["inquiries","الاستفسارات","Inquiries","inquiries"],["newInquiries","استفسارات جديدة","New inquiries","inquiries"]] as const;
  return <div className="ad-stack"><Notice locale={locale} {...result}/>
    <div className="ad-metrics">{metrics.map(([key,ar,en,section])=><a className="ad-metric ad-panel" href={"/"+locale+"/admin/"+section} key={key}><span>{t(locale,ar,en)}</span><strong>{result.data?result.data[key]:"—"}</strong><span className="ad-metric-link">{t(locale,"عرض الطلبات","View requests")} <span aria-hidden="true">{locale==="ar"?"←":"→"}</span></span></a>)}</div>
    <Panel><h2>{t(locale,"إدارة الموقع","Manage website")}</h2><div className="ad-quick">{(["courses","teachers","pages","media","settings","templates","privacy"] as Section[]).map(s=><a className="ad-quick-link" href={"/"+locale+"/admin/"+s} key={s}>{sectionTitle(locale,s)}<span aria-hidden="true">{locale==="ar"?"←":"→"}</span></a>)}</div></Panel>
  </div>;
}
export function AdminDashboard({locale,section,adminName}:{locale:Locale;section:Section;adminName:string}){
  const [open,setOpen]=useState(false);const action=useAction(locale);
  useEffect(()=>{
    let active=true;
    const check=()=>{void adminRequest("/api/admin/session").catch(error=>{if(active&&error instanceof AdminApiError&&error.status===401)window.location.replace("/"+locale+"/admin/login");});};
    const restore=(e:PageTransitionEvent)=>{if(e.persisted)window.location.reload();};
    window.addEventListener("pageshow",restore);window.addEventListener("focus",check);
    const timer=window.setInterval(check,60_000);
    return()=>{active=false;window.removeEventListener("pageshow",restore);window.removeEventListener("focus",check);window.clearInterval(timer);};
  },[locale]);
  const link=(s:Section)=>"/"+locale+"/admin/"+s;
  return <div className="ad-admin ad-shell">
    <a href="#ad-main" className="ad-skip">{t(locale,"تخطي إلى المحتوى","Skip to content")}</a>
    <aside className={"ad-sidebar"+(open?" ad-open":"")} id="ad-navigation">
      <a className="ad-brand" href={link("overview")}><div className="ad-mark" aria-hidden="true">FB</div><div><strong>{t(locale,"براعم المستقبل","Future Buds")}</strong><small>{t(locale,"لوحة الإدارة","Administration")}</small></div></a>
      <nav aria-label={t(locale,"قائمة الإدارة","Administration navigation")}>{groups.map(g=><div className="ad-nav-group" key={g.label[1]}><p>{t(locale,g.label[0],g.label[1])}</p>{g.items.map(([id,ar,en])=><a href={link(id)} key={id} aria-current={id===section?"page":undefined} className={id===section?"ad-current":""}><span>{t(locale,ar,en)}</span>{id===section&&<span aria-hidden="true" className="ad-nav-dot"/>}</a>)}</div>)}</nav>
    </aside>
    <div className="ad-workspace">
      <header className="ad-top"><div className="ad-top-left"><button className="ad-menu" aria-expanded={open} aria-controls="ad-navigation" onClick={()=>setOpen(v=>!v)}>{t(locale,"القائمة","Menu")}</button><span className="ad-user">{adminName}</span></div>
      <div className="ad-top-actions"><ThemeSwitcher/><a className="ad-button" href={"/"+(locale==="ar"?"en":"ar")+"/admin/"+section}>{locale==="ar"?"English":"العربية"}</a><a className="ad-button" href={"/"+locale}>{t(locale,"عرض الموقع","View site")}</a><button disabled={action.busy} onClick={()=>void action.run(async()=>{await sendJson("/api/auth/sign-out",{});window.location.replace("/"+locale+"/admin/login");})}>{t(locale,"خروج","Sign out")}</button></div></header>
      <main id="ad-main" className="ad-main" tabIndex={-1}>
        <div className="ad-heading"><div><p className="ad-muted">{t(locale,"لوحة الإدارة","Administration")}</p><h1>{sectionTitle(locale,section)}</h1></div></div>
        <Feedback error={action.error} success=""/>
        {section==="overview"?<Overview locale={locale}/>:section==="registrations"||section==="inquiries"?<Requests locale={locale} resource={section}/>:section==="media"?<MediaManager locale={locale}/>:section==="templates"||section==="privacy"?<SettingsManager locale={locale} section={section}/>:<ContentManager key={section} locale={locale} resource={section}/>}
      </main>
    </div>
  </div>;
}
