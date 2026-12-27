"use client";
import {useCallback,useState,type FormEvent} from "react";
import {adminRequest,sendJson,str,nameOf,type Row,type ListResult,AdminApiError} from "@/lib/admin/api";
import {fields,initialValues,buildPayload,optionLabel,pageBlocks,type Resource,type Value} from "@/lib/admin/content-forms";
import {t,sectionTitle,type Locale} from "@/lib/admin/sections";
import {Panel,Notice,Empty,Pager,Status,useLoad,useAction,Feedback} from "./common";
const limit=20;
export async function getOptions(resource:Resource){
  const result:Row[]=[];
  for(let page=1;page<=10;page++){
    const response=await adminRequest<ListResult>("/api/admin/content/"+resource+"?page="+page+"&limit=50");
    result.push(...response.items);
    if(result.length>=response.total)return result;
  }
  throw new AdminApiError(409,"CONFLICT");
}
export function ContentManager({locale,resource}:{locale:Locale;resource:Resource}){
  const path="/api/admin/content/"+resource;
  const [page,setPage]=useState(1),[draft,setDraft]=useState(""),[q,setQ]=useState(""),[editing,setEditing]=useState<Row|null|undefined>(undefined),[savedNotice,setSavedNotice]=useState(false);
  const load=useCallback(()=>adminRequest<ListResult>(path+"?"+new URLSearchParams({page:String(page),limit:String(limit),q})),[path,page,q]);
  const listing=useLoad(load,locale);
  return <div className="ad-stack">{savedNotice&&<p role="status" className="ad-success">{t(locale,"تم الحفظ بنجاح.","Saved successfully.")}</p>}<Panel>{resource==="settings"&&<p className="ad-muted">{t(locale,"رقم واتساب الرسمي ثابت ويُضبط في إعدادات السيرفر فقط.","The official WhatsApp number is fixed in server configuration.")}</p>}<div className="ad-panel-head">
    <form method="post" className="ad-toolbar" onSubmit={e=>{e.preventDefault();setPage(1);setQ(draft.trim());listing.refresh();setEditing(undefined);}}>
      {resource!=="settings"&&<><label>{t(locale,"بحث","Search")}<input maxLength={100} value={draft} onChange={e=>setDraft(e.target.value)}/></label><button>{t(locale,"بحث","Search")}</button></>}
    </form><button className="ad-primary" disabled={listing.loading||(resource==="settings"&&!!listing.data?.total)} onClick={()=>setEditing(null)}>{t(locale,"إضافة","Add")} +</button>
  </div></Panel>
  {editing!==undefined&&<Editor key={editing?str(editing.id):"new"} locale={locale} resource={resource} row={editing} close={()=>setEditing(undefined)} saved={()=>{setSavedNotice(true);setEditing(undefined);listing.refresh();}}/>}
  <Panel><Notice locale={locale} {...listing}/>{listing.data&&<>{listing.data.items.length===0?<Empty locale={locale}/>:<div className="ad-table-scroll"><table><thead><tr><th>{sectionTitle(locale,resource)}</th><th>{t(locale,"الحالة","Status")}</th><th>{t(locale,"الإجراء","Action")}</th></tr></thead><tbody>
  {listing.data.items.map(row=><tr key={str(row.id)}><td>{resource==="settings"?t(locale,"بيانات التواصل","Contact settings"):nameOf(row,locale).slice(0,160)}{resource==="pages"&&<small className="ad-muted"> · {optionLabel("pageKey",str(row.pageKey),locale)} / {optionLabel("blockKey",str(row.blockKey),locale)}</small>}</td><td>{row.status!==undefined||row.enabled!==undefined||row.active!==undefined?<Status locale={locale} value={row.status??row.enabled??row.active}/>: "—"}</td><td><button onClick={()=>setEditing(row)}>{t(locale,"تعديل","Edit")}</button></td></tr>)}
  </tbody></table></div>}<Pager locale={locale} page={page} total={listing.data.total} limit={limit} onChange={p=>{setPage(p);setEditing(undefined);}}/></>}</Panel>
  </div>;
}
function Editor({locale,resource,row,close,saved}:{locale:Locale;resource:Resource;row:Row|null;close:()=>void;saved:()=>void}){
  const [values,setValues]=useState(()=>initialValues(resource,row)),[validation,setValidation]=useState("");
  const [publishApproved,setPublishApproved]=useState(false);
  const action=useAction(locale);
  const load=useCallback(async()=>{
    const resources=[...new Set(fields[resource].flatMap(f=>f.lookup?[f.lookup]:[]))];
    const options:Partial<Record<Resource,Row[]>>={};
    for(const r of resources)options[r]=await getOptions(r);
    return options;
  },[resource]);
  const choices=useLoad(load,locale);
  function set(key:string,value:Value){setValues(prev=>{
    const result={...prev,[key]:value};
    if(key==="pageKey")result.blockKey="";
    if(key==="stageIds"&&Array.isArray(value))result.gradeIds=(Array.isArray(prev.gradeIds)?prev.gradeIds:[]).filter(id=>choices.data?.grades?.some(g=>g.id===id&&value.includes(str(g.stageId))));
    return result;
  });}
  const needsApproval=values.status==="PUBLISHED"||values.enabled===true||values.active===true||resource==="settings";
  function submit(e:FormEvent){e.preventDefault();setValidation("");const result=buildPayload(resource,values);
    if(!result.success){setValidation(t(locale,"راجعي الحقول التالية: ","Check these fields: ")+result.error.issues.map(i=>{const key=i.path.join(".");const field=fields[resource].find(f=>f.key===key);return field?t(locale,...field.label):key||resource;}).join(", "));return;}
    if(needsApproval&&!publishApproved){setValidation(t(locale,"أكدي اعتماد المحتوى قبل النشر.","Confirm content approval before publishing."));return;}
    void action.run(async()=>{const path="/api/admin/content/"+resource+(row?"?id="+encodeURIComponent(str(row.id)):"");await sendJson(path,result.data,row?"PUT":"POST");saved();});
  }
  return <Panel><div className="ad-panel-head"><h2>{row?t(locale,"تعديل البيانات","Edit record"):t(locale,"إضافة بيانات","Add record")}</h2><button onClick={close}>{t(locale,"إلغاء","Cancel")}</button></div>
  <Notice locale={locale} {...choices}/>
  {choices.data&&<form method="post" className="ad-stack" onSubmit={submit}><div className="ad-fields">
  {fields[resource].map(field=>{
    const v=values[field.key],label=t(locale,...field.label),fixed=!!row&&field.fixed;
    let options=field.options??[];
    if(field.key==="blockKey")options=(pageBlocks[str(values.pageKey)]??[]).map(v=>[v,v]);
    if(field.lookup){let list=choices.data?.[field.lookup]??[];
      if(field.key==="gradeIds")list=list.filter(g=>Array.isArray(values.stageIds)&&values.stageIds.includes(str(g.stageId)));
      options=list.map(r=>[str(r.id),nameOf(r,locale)]);
    }
    if(field.kind==="checkbox")return <label key={field.key} className="ad-check"><input type="checkbox" checked={v===true} onChange={e=>set(field.key,e.target.checked)}/>{label}</label>;
    if(field.kind==="multi")return <fieldset key={field.key} className="ad-multi"><legend>{label}</legend>{options.length===0?<span className="ad-muted">{t(locale,"لا توجد خيارات","No options")}</span>:options.map(([id,name])=><label className="ad-check" key={id}><input type="checkbox" checked={Array.isArray(v)&&v.includes(id)} onChange={e=>{const selected=Array.isArray(v)?v:[];set(field.key,e.target.checked?[...selected,id]:selected.filter(x=>x!==id));}}/>{name}</label>)}</fieldset>;
    return <label key={field.key} className={field.kind==="textarea"?"ad-wide":""}>{label}{field.required&&<span aria-hidden="true"> *</span>}
      {field.kind==="textarea"?<textarea value={str(v)} maxLength={field.max} required={field.required} rows={4} onChange={e=>set(field.key,e.target.value)}/>:field.kind==="select"?<select disabled={fixed} required={field.required} value={str(v)} onChange={e=>set(field.key,e.target.value)}><option value="">—</option>{options.map(([id,name])=><option key={id} value={id}>{optionLabel(field.key,name,locale)}</option>)}</select>:<input value={str(v)} readOnly={fixed} required={field.required} maxLength={field.max} type={field.kind==="number"?"number":field.kind==="email"?"email":field.kind==="url"?"url":field.kind==="phone"?"tel":"text"} min={field.kind==="number"?0:undefined} dir={field.kind==="phone"||field.kind==="url"?"ltr":undefined} onChange={e=>set(field.key,e.target.value)}/>}
    </label>;
  })}
  </div>{(resource==="courses"||resource==="teachers"||resource==="pages")&&row&&<a href={"/"+locale+"/admin/media"}>{t(locale,"إدارة الصور وربطها من مكتبة الصور","Attach or replace images in Media Library")}</a>}
  {needsApproval&&<label className="ad-check"><input type="checkbox" checked={publishApproved} onChange={e=>setPublishApproved(e.target.checked)}/>{t(locale,"أؤكد اعتماد العميلة للمحتوى والعرض قبل النشر.","I confirm the client's approval of this content before publication.")}</label>}
  {validation&&<p role="alert" className="ad-alert">{validation}</p>}<Feedback {...action}/><div className="ad-actions"><button className="ad-primary" disabled={action.busy}>{t(locale,"حفظ","Save")}</button><button type="button" onClick={close}>{t(locale,"إلغاء","Cancel")}</button></div>
  </form>}</Panel>;
}
