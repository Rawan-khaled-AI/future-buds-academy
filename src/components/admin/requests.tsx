"use client";
import {useCallback,useState,type FormEvent} from "react";
import {sendJson,str,nameOf,type ListResult,type Row} from "@/lib/admin/api";
import {t,type Locale} from "@/lib/admin/sections";
import {Notice,Panel,Pager,Empty,useLoad,useAction,Feedback} from "./common";
import {WhatsAppContact} from "./whatsapp-contact";
import {getOptions} from "./content";
const limit=20;
function date(value:unknown,locale:Locale){const d=new Date(str(value));return Number.isNaN(d.getTime())?"—":d.toLocaleString(locale==="ar"?"ar-EG":"en-GB",{dateStyle:"medium",timeStyle:"short"});}
export function Requests({locale,resource}: {locale:Locale;resource:"registrations"|"inquiries"}){
  const registration=resource==="registrations",path="/api/admin/requests/"+resource;
  const [page,setPage]=useState(1),[draft,setDraft]=useState(""),[q,setQ]=useState(""),[status,setStatus]=useState(""),[stageId,setStage]=useState(""),[selected,setSelected]=useState<Row|null>(null),[updated,setUpdated]=useState(false);
  const load=useCallback(()=>sendJson<ListResult>(path,{action:"search",page,limit,q,...(status?{status}:{}),...(stageId?{stageId}:{})}),[path,page,q,status,stageId]);
  const listing=useLoad(load,locale);
  const loadStages=useCallback(()=>registration?getOptions("stages"):Promise.resolve([]),[registration]);
  const stages=useLoad(loadStages,locale);
  function search(e:FormEvent){e.preventDefault();setPage(1);setQ(draft.trim());setSelected(null);listing.refresh();}
  return <div className="ad-stack">{updated&&<p className="ad-success" role="status">{t(locale,"تم تحديث الطلب.","Request updated.")}</p>}
    <Panel><form method="post" className="ad-toolbar" onSubmit={search}>
      <label>{t(locale,"بحث","Search")}<input value={draft} onChange={e=>setDraft(e.target.value)} maxLength={100} placeholder={t(locale,"الاسم أو الهاتف","Name or phone")}/></label>
      <label>{t(locale,"الحالة","Status")}<select value={status} onChange={e=>{setStatus(e.target.value);setPage(1);setSelected(null);}}><option value="">{t(locale,"الكل","All")}</option><option value="NEW">{t(locale,"جديد","New")}</option><option value="CONTACTED">{t(locale,"تم التواصل","Contacted")}</option></select></label>
      {registration&&<label>{t(locale,"المرحلة","Stage")}<select value={stageId} onChange={e=>{setStage(e.target.value);setPage(1);setSelected(null);}}><option value="">{t(locale,"الكل","All")}</option>{stages.data?.map(s=><option key={str(s.id)} value={str(s.id)}>{nameOf(s,locale)}</option>)}</select></label>}
      <button className="ad-primary">{t(locale,"بحث","Search")}</button>
    </form></Panel>
    <Panel><Notice locale={locale} {...listing}/>{listing.data&&<>{listing.data.items.length===0?<Empty locale={locale}/>:<div className="ad-table-scroll"><table><thead><tr><th>{t(locale,"الاسم","Name")}</th><th>{registration?t(locale,"المرحلة / الصف","Stage / grade"):t(locale,"الموضوع","Topic")}</th><th>WhatsApp</th><th>{t(locale,"التاريخ","Date")}</th><th>{t(locale,"الإجراء","Action")}</th></tr></thead><tbody>
      {listing.data.items.map(r=><tr key={str(r.id)}><td>{str(registration?r.studentName:r.name)}</td><td>{registration?[str(r.stageLabelSnapshot),str(r.gradeLabelSnapshot)].filter(Boolean).join(" / "):str(r.topic)}</td><td dir="ltr">{str(r.whatsappPhone)||"—"}</td><td>{date(r.createdAt,locale)}</td><td><div className="ad-request-actions"><button onClick={()=>setSelected(r)}>{t(locale,"التفاصيل","Details")}</button><WhatsAppContact key={str(r.whatsappPhone)} locale={locale} resource={resource} id={str(r.id)} phone={str(r.whatsappPhone)}/><RequestStatusSelect locale={locale} resource={resource} id={str(r.id)} status={r.status} onSaved={()=>{setUpdated(true);if(status)setPage(1);listing.refresh();}}/></div></td></tr>)}
    </tbody></table></div>}<Pager locale={locale} page={page} total={listing.data.total} limit={limit} onChange={p=>{setPage(p);setSelected(null);}}/></>}</Panel>
    {selected&&<RequestDetail key={str(selected.id)} locale={locale} row={selected} resource={resource} close={()=>setSelected(null)} changed={()=>{setUpdated(true);setSelected(null);listing.refresh();}}/>}
  </div>;
}
export function RequestStatusSelect({locale,resource,id,status,onSaved}:{locale:Locale;resource:"registrations"|"inquiries";id:string;status:unknown;onSaved:()=>void}){
  const action=useAction(locale);
  const current=status==="NEW"||status==="CONTACTED"?status:"";
  function change(next:string){
    if(action.busy||!current||next===current||(next!=="NEW"&&next!=="CONTACTED"))return;
    if(next==="CONTACTED"&&!window.confirm(t(locale,"هل تم التواصل بالفعل؟","Has contact actually taken place?")))return;
    void action.run(async()=>{await sendJson("/api/admin/requests/"+resource,{action:"status",id,status:next});onSaved();});
  }
  return <div className="ad-request-status">
    <select aria-label={t(locale,"حالة الطلب","Request status")} aria-busy={action.busy} className={"ad-request-status-select ad-request-status-"+current.toLowerCase()} value={current} disabled={action.busy||!current} onChange={e=>change(e.target.value)}>
      {!current&&<option value="">—</option>}
      <option value="NEW">{t(locale,"جديد","New")}</option>
      <option value="CONTACTED">{t(locale,"تم التواصل","Contacted")}</option>
    </select>
    {action.error&&<p role="alert" className="ad-whatsapp-feedback">{action.error}</p>}
  </div>;
}
function RequestDetail({locale,row,resource,close,changed}:{locale:Locale;row:Row;resource:"registrations"|"inquiries";close:()=>void;changed:()=>void}){
  const registration=resource==="registrations",path="/api/admin/requests/"+resource,id=str(row.id),action=useAction(locale);
  const [confirm,setConfirm]=useState(false);
  const details: [string,string,unknown][] = registration?[
    ["العمر","Age",row.ageYears??row.ageGroup],["المرحلة","Stage",row.stageLabelSnapshot],["الصف","Grade",row.gradeLabelSnapshot],["الكورس","Course",row.courseLabelSnapshot],["المادة","Subject",row.subjectLabelSnapshot],["إصدار الموافقة","Consent version",row.consentVersion],["الموافقة","Consent actor",row.consentActor==="GUARDIAN"?t(locale,"ولي الأمر","Guardian"):t(locale,"طالب بالغ","Adult learner")],["وقت الموافقة","Consent time",date(row.consentAt,locale)],
  ]:[["الموضوع","Topic",row.topic],["الرسالة","Message",row.message]];
  function correct(e:FormEvent<HTMLFormElement>){e.preventDefault();const f=new FormData(e.currentTarget);const value=(k:string)=>String(f.get(k)??"").trim();void action.run(async()=>{
    await sendJson(path,{action:"correct",id,...(registration?{studentName:value("name"),guardianName:value("guardianName")||null,guardianPhone:value("phone")||null,whatsappPhone:value("whatsappPhone"),notes:value("notes")||null}:{name:value("name"),phone:value("phone")||null,whatsappPhone:value("whatsappPhone")||null})});changed();
  });}
  return <Panel><div className="ad-panel-head"><h2>{t(locale,"تفاصيل الطلب","Request details")}</h2><button onClick={close}>{t(locale,"إغلاق","Close")}</button></div>
    <div className="ad-details">{details.map(([ar,en,v])=><div key={en}><span className="ad-muted">{t(locale,ar,en)}</span><p>{str(v)||"—"}</p></div>)}</div>
    <form method="post" className="ad-stack" onSubmit={correct}>
      <div className="ad-fields"><label>{t(locale,"الاسم","Name")}<input name="name" required maxLength={160} defaultValue={str(registration?row.studentName:row.name)}/></label>
      {registration&&<label>{t(locale,"ولي الأمر","Guardian")}<input name="guardianName" maxLength={160} defaultValue={str(row.guardianName)}/></label>}
      <label>{t(locale,"رقم الهاتف","Phone")}<input name="phone" type="tel" dir="ltr" pattern="\+[1-9][0-9]{7,14}" defaultValue={str(registration?row.guardianPhone:row.phone)}/></label>
      <label>WhatsApp<input name="whatsappPhone" type="tel" dir="ltr" required={registration} pattern="\+[1-9][0-9]{7,14}" defaultValue={str(row.whatsappPhone)}/></label></div>
      {registration&&<label>{t(locale,"الملاحظات","Notes")}<textarea name="notes" maxLength={1000} defaultValue={str(row.notes)}/></label>}
      <button disabled={action.busy} className="ad-primary">{t(locale,"حفظ التعديلات","Save changes")}</button>
    </form>
    <div className="ad-actions">
      <WhatsAppContact locale={locale} resource={resource} id={id} phone={str(row.whatsappPhone)}/>
    </div>
    <div className="ad-danger-zone"><label className="ad-check"><input type="checkbox" checked={confirm} onChange={e=>setConfirm(e.target.checked)}/>{t(locale,"أؤكد حذف هذا الطلب نهائيًا من البيانات الحالية.","I confirm permanent deletion of this record from the live database.")}</label><button className="ad-danger" disabled={!confirm||action.busy} onClick={()=>void action.run(async()=>{await sendJson(path,{action:"delete",id,confirmed:true});changed();})}>{t(locale,"حذف الطلب","Delete request")}</button></div>
    <Feedback {...action}/>
  </Panel>;
}
