"use client";
import Image from "next/image";
import {useCallback,useState,type FormEvent} from "react";
import {adminRequest,sendJson,str,obj,nameOf,type Row,type ListResult} from "@/lib/admin/api";
import {t,type Locale} from "@/lib/admin/sections";
import {Panel,Notice,Empty,Pager,useLoad,useAction,Feedback} from "./common";
import {getOptions} from "./content";
import {UploadImage} from "./image-picker";
const limit=20;
type MediaList=ListResult&{usage:{bytes:number;count:number;maxBytes:number;maxImages:number}};
export function MediaManager({locale}:{locale:Locale}){
 const [page,setPage]=useState(1),[selected,setSelected]=useState<Row|null>(null);
 const load=useCallback(()=>adminRequest<MediaList>("/api/admin/media?page="+page+"&limit="+limit),[page]);
 const listing=useLoad(load,locale);
 return <div className="ad-stack"><Panel><div className="ad-panel-head"><div><h2>{t(locale,"رفع صورة","Upload image")}</h2><p className="ad-muted">{t(locale,"ارفعي الصور مرة واحدة واستخدميها في المدرسين والكورسات والتقييمات.","Upload once and reuse images for teachers, courses and reviews.")}</p></div></div>
 {listing.data&&<div className="ad-media-usage"><div><strong>{t(locale,"المساحة المستخدمة","Storage used")}</strong><span dir="ltr">{(listing.data.usage.bytes/1048576).toFixed(1)} / {(listing.data.usage.maxBytes/1048576).toFixed(0)} MiB</span><progress aria-label={t(locale,"المساحة المستخدمة","Storage used")} value={listing.data.usage.bytes} max={listing.data.usage.maxBytes}/></div><div><strong>{t(locale,"عدد الصور","Images")}</strong><span dir="ltr">{listing.data.usage.count} / {listing.data.usage.maxImages}</span><progress aria-label={t(locale,"عدد الصور","Images")} value={listing.data.usage.count} max={listing.data.usage.maxImages}/></div></div>}
 <UploadImage locale={locale} onUploaded={item=>{setSelected(item);setPage(1);listing.refresh();}}/></Panel>
 {selected&&<MediaEditor key={str(selected.id)} locale={locale} row={selected} close={()=>setSelected(null)} refresh={()=>listing.refresh()} removed={()=>{setSelected(null);listing.refresh();}}/>}
 <Panel><h2>{t(locale,"الصور المرفوعة","Uploaded images")}</h2><Notice locale={locale} {...listing}/>{listing.data&&<>{listing.data.items.length===0?<Empty locale={locale}/>:<div className="ad-media-grid">{listing.data.items.map(row=><button className="ad-media-card" key={str(row.id)} onClick={()=>setSelected(row)}>
   <Image unoptimized loading="lazy" width={Number(row.width)||1} height={Number(row.height)||1} src={"/api/admin/media/"+encodeURIComponent(str(row.id))} alt={str(row[locale==="ar"?"altAr":"altEn"])||t(locale,"معاينة الصورة","Image preview")}/>
   <span>{str(row[locale==="ar"?"altAr":"altEn"])||t(locale,"بدون وصف","No description")}</span><small className="ad-muted">{str(row.width)} × {str(row.height)} · {Math.round(Number(row.bytes)/1024)} KiB</small></button>)}</div>}<Pager locale={locale} page={page} total={listing.data.total} limit={limit} onChange={setPage}/></>}</Panel>
 </div>;
}
function MediaEditor({locale,row,close,refresh,removed}:{locale:Locale;row:Row;close:()=>void;refresh:()=>void;removed:()=>void}){
 const id=str(row.id),path="/api/admin/media/"+encodeURIComponent(id),action=useAction(locale);
 const [target,setTarget]=useState("course"),[targetId,setTargetId]=useState(""),[slot,setSlot]=useState("image"),[confirm,setConfirm]=useState(false);
 const load=useCallback(()=>getOptions(target==="course"?"courses":target==="teacher"?"teachers":target==="review"?"reviews":"pages"),[target]);
 const options=useLoad(load,locale);
 const counts=obj(row._count);
 function alt(e:FormEvent<HTMLFormElement>){e.preventDefault();const data=new FormData(e.currentTarget);void action.run(async()=>{await sendJson(path,{action:"alt",altAr:String(data.get("ar")),altEn:String(data.get("en"))});refresh();});}
 function link(kind:"attach"|"detach"){void action.run(async()=>{await sendJson(path,{action:kind,target,targetId,...(target==="page"?{slot}:{})});refresh();});}
 return <Panel><div className="ad-panel-head"><h2>{t(locale,"إدارة الصورة","Manage image")}</h2><button onClick={close}>{t(locale,"إغلاق","Close")}</button></div>
 <div className="ad-media-detail"><Image unoptimized width={Number(row.width)||1} height={Number(row.height)||1} src={path} alt={str(row[locale==="ar"?"altAr":"altEn"])||t(locale,"معاينة الصورة","Image preview")}/><form method="post" className="ad-stack" onSubmit={alt}><label>{t(locale,"وصف الصورة بالعربية","Arabic alt text")}<input name="ar" required maxLength={250} defaultValue={str(row.altAr)}/></label><label>{t(locale,"وصف الصورة بالإنجليزية","English alt text")}<input name="en" required maxLength={250} defaultValue={str(row.altEn)}/></label><button className="ad-primary" disabled={action.busy}>{t(locale,"حفظ الوصف","Save alt text")}</button></form></div>
 <p className="ad-muted">{t(locale,"الارتباطات وقت فتح الصورة:","References when opened:")} {Object.values(counts).reduce<number>((n,v)=>n+(Number(v)||0),0)}</p>
 <div className="ad-fields"><label>{t(locale,"ربط الصورة بـ","Attach image to")}<select value={target} onChange={e=>{setTarget(e.target.value);setTargetId("");}}><option value="course">{t(locale,"كورس","Course")}</option><option value="teacher">{t(locale,"مدرس","Teacher")}</option><option value="review">{t(locale,"تقييم","Review")}</option><option value="page">{t(locale,"قسم من صفحة","Page block")}</option></select></label>
 {<label>{t(locale,"العنصر","Record")}<select value={targetId} onChange={e=>setTargetId(e.target.value)} disabled={options.loading}><option value="">—</option>{options.data?.map(r=><option key={str(r.id)} value={str(r.id)}>{nameOf(r,locale).slice(0,120)} {target==="page"?str(r.pageKey)+"/"+str(r.blockKey):""}</option>)}</select></label>}
 {target==="page"&&<label>{t(locale,"مكان الصورة","Image slot")}<select value={slot} onChange={e=>setSlot(e.target.value)}>{["image",...Array.from({length:6},(_,i)=>"gallery-"+(i+1))].map(s=><option key={s}>{s}</option>)}</select></label>}</div>
 <Notice locale={locale} {...options}/><p className="ad-muted">{t(locale,"احفظي الوصف أولًا. الربط بعنصر منشور يجعل الصورة متاحة للزوار. الاستبدال لا يحذف الصورة السابقة.","Save alt text first. Attaching to published content makes it public. Replacement keeps the previous image.")}</p>
 <div className="ad-actions"><button className="ad-primary" disabled={action.busy||!targetId} onClick={()=>link("attach")}>{t(locale,"ربط / استبدال","Attach / replace")}</button><button disabled={action.busy||!targetId} onClick={()=>link("detach")}>{t(locale,"فصل الصورة","Detach image")}</button></div>
 <div className="ad-danger-zone"><label className="ad-check"><input type="checkbox" checked={confirm} onChange={e=>setConfirm(e.target.checked)}/>{t(locale,"أؤكد حذف الصورة نهائيًا إذا لم تكن مرتبطة.","Confirm permanent removal if unused.")}</label><button className="ad-danger" disabled={!confirm||action.busy} onClick={()=>void action.run(async()=>{await sendJson(path,{action:"delete",confirmed:true});removed();})}>{t(locale,"حذف الصورة","Delete image")}</button></div>
 <Feedback {...action}/></Panel>;
}
