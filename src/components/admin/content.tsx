"use client";
import {useCallback,useState,type FormEvent} from "react";
import {adminRequest,sendJson,str,obj,nameOf,type Row,type ListResult,AdminApiError} from "@/lib/admin/api";
import {fields,initialValues,buildPayload,optionLabel,pageBlocks,type Resource,type Value} from "@/lib/admin/content-forms";
import {isFixedPage} from "@/lib/admin/edit-policy";
import {t,sectionTitle,type Locale} from "@/lib/admin/sections";
import {ContentImagePicker} from "./image-picker";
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
  const teacherAction=useAction(locale);
  function changeTeacher(row:Row,action:"hide"|"publish"|"delete"){
    if(teacherAction.busy||editing!==undefined)return;
    const label=nameOf(row,locale);
    const confirmation=action==="delete"?t(locale,
      "حذف نهائي لـ "+label+"؟ سيُحذف الملف وروابطه بالكورسات، ولن تُحذف الكورسات أو الصور من المكتبة.",
      "Permanently delete "+label+"? The profile and course links will be removed, but courses and library images will remain."):
      action==="hide"?t(locale,"إخفاء "+label+" من الموقع مع الاحتفاظ بالبيانات؟","Hide "+label+" from the website while keeping the data?"):
      t(locale,"أؤكد اعتماد نشر "+label+" وصورتها على الموقع.","I confirm approval to publish "+label+" and their image on the website.");
    if(!window.confirm(confirmation))return;
    setSavedNotice(false);
    void teacherAction.run(async()=>{
      await sendJson(path+"?id="+encodeURIComponent(str(row.id)),{action,confirmed:true},"PATCH");
      if(action==="delete"&&page>1&&listing.data?.items.length===1)setPage(page-1);
      listing.refresh();
    },action==="delete"?t(locale,"تم الحذف النهائي.","Permanently deleted."):
      action==="hide"?t(locale,"تم الإخفاء من الموقع.","Hidden from the website."):t(locale,"تم النشر على الموقع.","Published on the website."));
  }
  return <div className="ad-stack">{savedNotice&&<p role="status" className="ad-success">{t(locale,"تم الحفظ بنجاح.","Saved successfully.")}</p>}<Panel>{resource==="settings"&&<p className="ad-muted">{t(locale,"الاسم ورقم واتساب الرسمي ثابتان. يمكنك تحديث رقم الهاتف والبريد ومواعيد التواصل.","The academy name and official WhatsApp number are fixed. You can update phone, email and office hours.")}</p>}{resource==="pages"&&<p className="ad-muted">{t(locale,"الرؤية والرسالة والأهداف ثابتة؛ يمكنك تعديل بقية محتوى الصفحات.","Vision, mission and goals are fixed; you can edit other page content.")}</p>}<div className="ad-panel-head">
    <form method="post" className="ad-toolbar" onSubmit={e=>{e.preventDefault();setPage(1);setQ(draft.trim());listing.refresh();setEditing(undefined);}}>
      {resource!=="settings"&&<><label>{t(locale,"بحث","Search")}<input maxLength={100} value={draft} onChange={e=>setDraft(e.target.value)}/></label><button>{t(locale,"بحث","Search")}</button></>}
    </form><button className="ad-primary" disabled={teacherAction.busy||listing.loading||(resource==="settings"&&!!listing.data?.total)} onClick={()=>setEditing(null)}>{t(locale,"إضافة","Add")} +</button>
  </div></Panel>
  {editing!==undefined&&<Editor key={editing?str(editing.id):"new"} locale={locale} resource={resource} row={editing} close={()=>setEditing(undefined)} saved={()=>{setSavedNotice(true);setEditing(undefined);listing.refresh();}}/>}
  <Panel><Feedback {...teacherAction}/><Notice locale={locale} {...listing}/>{listing.data&&<>{listing.data.items.length===0?<Empty locale={locale}/>:<div className="ad-table-scroll"><table><thead><tr><th>{sectionTitle(locale,resource)}</th><th>{t(locale,"الحالة","Status")}</th><th>{t(locale,"الإجراء","Action")}</th></tr></thead><tbody>
  {listing.data.items.map(row=><tr key={str(row.id)}><td>{resource==="settings"?t(locale,"بيانات التواصل","Contact settings"):nameOf(row,locale).slice(0,160)}{resource==="pages"&&<small className="ad-muted"> · {optionLabel("pageKey",str(row.pageKey),locale)} / {optionLabel("blockKey",str(row.blockKey),locale)}</small>}</td><td>{row.status!==undefined||row.enabled!==undefined||row.active!==undefined?resource==="teachers"&&row.status==="ARCHIVED"?<span className="ad-status ad-status-archived">{t(locale,"مخفي","Hidden")}</span>:<Status locale={locale} value={row.status??row.enabled??row.active}/>: "—"}</td><td>{resource==="pages"&&isFixedPage(row.pageKey,row.blockKey)?<span className="ad-fixed">{t(locale,"محتوى ثابت","Fixed content")}</span>:<div className="ad-actions"><button disabled={teacherAction.busy} onClick={()=>setEditing(row)}>{t(locale,"تعديل","Edit")}</button>{resource==="teachers"&&<>
    {row.status==="PUBLISHED"?<button type="button" disabled={teacherAction.busy||editing!==undefined} onClick={()=>changeTeacher(row,"hide")}>{t(locale,"إخفاء من الموقع","Hide from website")}</button>:<button type="button" disabled={teacherAction.busy||editing!==undefined} onClick={()=>changeTeacher(row,"publish")}>{row.status==="ARCHIVED"?t(locale,"إظهار على الموقع","Show on website"):t(locale,"نشر على الموقع","Publish on website")}</button>}
    <button type="button" className="ad-danger" disabled={teacherAction.busy||editing!==undefined} onClick={()=>changeTeacher(row,"delete")}>{t(locale,"حذف نهائي","Delete permanently")}</button>
    </>}</div>}</td></tr>)}
  </tbody></table></div>}<Pager locale={locale} page={page} total={listing.data.total} limit={limit} onChange={p=>{setPage(p);setEditing(undefined);}}/></>}</Panel>
  </div>;
}
function Editor({locale,resource,row,close,saved}:{locale:Locale;resource:Resource;row:Row|null;close:()=>void;saved:()=>void}){
  const [values,setValues]=useState(()=>initialValues(resource,row)),[validation,setValidation]=useState("");
  const [publishApproved,setPublishApproved]=useState(false);
  const [imageId,setImageId]=useState<string|null|undefined>(undefined),[imagePending,setImagePending]=useState(false);
  const supportsImage=resource==="teachers"||resource==="courses"||resource==="reviews";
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
  function submit(e:FormEvent){e.preventDefault();if(imagePending||action.busy)return;setValidation("");const result=buildPayload(resource,values);
    if(!result.success){setValidation(t(locale,"راجعي الحقول التالية: ","Check these fields: ")+result.error.issues.map(i=>{const key=i.path.join(".");const field=fields[resource].find(f=>f.key===key);return field?t(locale,...field.label):key||resource;}).join(", "));return;}
    if(needsApproval&&!publishApproved){setValidation(t(locale,"أكدي اعتماد المحتوى قبل النشر.","Confirm content approval before publishing."));return;}
    void action.run(async()=>{const path="/api/admin/content/"+resource+(row?"?id="+encodeURIComponent(str(row.id)):"");await sendJson(path,supportsImage&&imageId!==undefined?{...obj(result.data),imageId}:result.data,row?"PUT":"POST");saved();});
  }
  return <Panel><div className="ad-panel-head"><h2>{row?t(locale,"تعديل البيانات","Edit record"):t(locale,"إضافة بيانات","Add record")}</h2><button onClick={close}>{t(locale,"إلغاء","Cancel")}</button></div>
  <Notice locale={locale} {...choices}/>
  {choices.data&&<form method="post" className="ad-stack" onSubmit={submit}><div className="ad-fields">
  {fields[resource].map(field=>{
    const v=values[field.key],label=t(locale,...field.label),fixed=!!row&&(field.fixed||resource==="settings"&&["academyNameAr","academyNameEn"].includes(field.key));
    let options=field.options??[];
    if(field.key==="blockKey")options=(pageBlocks[str(values.pageKey)]??[]).filter(v=>!isFixedPage(values.pageKey,v)).map(v=>[v,v]);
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
  </div>{supportsImage&&<ContentImagePicker locale={locale} value={imageId===undefined?(str(row?.imageId)||null):imageId} onChange={setImageId} onPending={setImagePending}/>}
  {imagePending&&<p role="status" className="ad-muted">{t(locale,"ارفعي الصورة أو ألغِي اختيارها قبل حفظ البيانات.","Upload the image or cancel its selection before saving the record.")}</p>}
  {resource==="pages"&&row&&<a href={"/"+locale+"/admin/media"}>{t(locale,"إدارة الصور وربطها من مكتبة الصور","Attach or replace images in Media Library")}</a>}
  {needsApproval&&<label className="ad-check"><input type="checkbox" checked={publishApproved} onChange={e=>setPublishApproved(e.target.checked)}/>{t(locale,"أؤكد اعتماد العميلة للمحتوى والعرض قبل النشر.","I confirm the client's approval of this content before publication.")}</label>}
  {validation&&<p role="alert" className="ad-alert">{validation}</p>}<Feedback {...action}/><div className="ad-actions"><button className="ad-primary" disabled={action.busy||imagePending}>{t(locale,"حفظ","Save")}</button><button type="button" onClick={close}>{t(locale,"إلغاء","Cancel")}</button></div>
  </form>}</Panel>;
}
