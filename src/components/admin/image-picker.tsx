"use client";

import Image from "next/image";
import {useCallback,useEffect,useRef,useState} from "react";
import {adminRequest,sendJson,str,type Row,type ListResult} from "@/lib/admin/api";
import {t,type Locale} from "@/lib/admin/sections";
import {Feedback,Notice,Pager,useAction,useLoad} from "./common";

export const validImageFile=(file:Pick<File,"type"|"size">)=>
  ["image/png","image/jpeg","image/webp"].includes(file.type)&&file.size>0&&file.size<=8*1024*1024;
export const mediaPreview=(id:string)=>"/api/admin/media/"+encodeURIComponent(id);

export function UploadImage({locale,onUploaded,onPending}:{locale:Locale;onUploaded:(row:Row)=>void;onPending?:(pending:boolean)=>void}){
  const input=useRef<HTMLInputElement>(null),previewRef=useRef("");
  const [file,setFile]=useState<File|null>(null),[preview,setPreview]=useState(""),[drag,setDrag]=useState(false);
  const [ar,setAr]=useState(""),[en,setEn]=useState(""),[approved,setApproved]=useState(false);
  const [stored,setStored]=useState<Row|null>(null),[error,setError]=useState("");
  const action=useAction(locale);
  useEffect(()=>()=>{if(previewRef.current)URL.revokeObjectURL(previewRef.current);},[]);
  function resetFile(){
    if(previewRef.current)URL.revokeObjectURL(previewRef.current);
    previewRef.current="";setPreview("");setFile(null);setStored(null);
    setApproved(false);setAr("");setEn("");setError("");
    if(input.current)input.current.value="";
    onPending?.(false);
  }
  function select(next:File|undefined){
    if(action.busy||stored||!next)return;
    if(!validImageFile(next)){setError(t(locale,"اختاري صورة JPG أو PNG أو WebP لا تتجاوز 8 ميجابايت.","Choose a JPG, PNG or WebP image up to 8 MiB."));return;}
    resetFile();previewRef.current=URL.createObjectURL(next);setPreview(previewRef.current);setFile(next);onPending?.(true);
  }
  function upload(){
    if(!file||!approved||!ar.trim()||!en.trim())return;
    void action.run(async()=>{
      let item=stored;
      if(!item){
        item=(await adminRequest<{item:Row}>("/api/admin/media",{method:"POST",headers:{"Content-Type":file.type,"X-Media-Approved":"true"},body:file})).item;
        setStored(item);
      }
      await sendJson(mediaPreview(str(item.id)),{action:"alt",altAr:ar.trim(),altEn:en.trim()});
      const result={...item,altAr:ar.trim(),altEn:en.trim()};
      resetFile();onUploaded(result);
    },t(locale,"تم رفع الصورة وحفظ وصفها.","Image uploaded and description saved."));
  }
  return <div className="ad-image-upload">
    <div className={"ad-dropzone"+(drag?" ad-drag-active":"")} onDragOver={e=>{e.preventDefault();if(!action.busy&&!stored)setDrag(true);}} onDragLeave={()=>setDrag(false)} onDrop={e=>{e.preventDefault();setDrag(false);select(e.dataTransfer.files[0]);}}>
      {preview?<Image unoptimized src={preview} alt={t(locale,"معاينة الصورة قبل الرفع","Image preview before upload")} width={220} height={150} className="ad-upload-preview"/>:<div className="ad-upload-icon" aria-hidden="true"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M12 16V4m-5 5 5-5 5 5M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4"/></svg></div>}
      <strong>{file?file.name:t(locale,"اسحبي الصورة هنا أو اختاريها من الجهاز","Drop an image here or choose from your device")}</strong>
      <small className="ad-muted" dir="auto">{file?(file.size/1048576).toFixed(2)+" MiB":"JPG · PNG · WebP · "+t(locale,"حتى 8 ميجابايت","up to 8 MiB")}</small>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={e=>select(e.target.files?.[0])}/>
      <div className="ad-actions"><button type="button" disabled={action.busy||!!stored} onClick={()=>input.current?.click()}>{file?t(locale,"تغيير الصورة","Change image"):t(locale,"اختيار صورة","Choose image")}</button>{file&&<button type="button" disabled={action.busy} onClick={resetFile}>{t(locale,"إلغاء الاختيار","Cancel selection")}</button>}</div>
    </div>
    {error&&<p role="alert" className="ad-alert">{error}</p>}
    {file&&<>
      <div className="ad-fields"><label>{t(locale,"وصف الصورة بالعربية","Arabic image description")}<input value={ar} maxLength={250} disabled={action.busy} onChange={e=>setAr(e.target.value)}/></label><label>{t(locale,"وصف الصورة بالإنجليزية","English image description")}<input value={en} maxLength={250} disabled={action.busy} onChange={e=>setEn(e.target.value)}/></label></div>
      <label className="ad-check"><input type="checkbox" checked={approved} disabled={action.busy} onChange={e=>setApproved(e.target.checked)}/>{t(locale,"الصورة معتمدة ومسموح بنشرها، ولا تتضمن بيانات شخصية بدون إذن.","This image is approved for publication and contains no unauthorized personal data.")}</label>
      {stored&&<p className="ad-muted">{t(locale,"تم رفع الملف. أكملي حفظ الوصف دون إعادة رفعه.","File uploaded. Finish saving its description without re-uploading.")}</p>}
      <button type="button" className="ad-primary" disabled={action.busy||!approved||!ar.trim()||!en.trim()} onClick={upload}>{action.busy?t(locale,"جارٍ الحفظ…","Saving…"):stored?t(locale,"إكمال حفظ الوصف","Finish saving description"):t(locale,"رفع الصورة وحفظ الوصف","Upload image and save description")}</button>
    </>}
    <Feedback {...action}/>
  </div>;
}

export function ContentImagePicker({locale,value,onChange,onPending}:{locale:Locale;value:string|null;onChange:(id:string|null)=>void;onPending:(pending:boolean)=>void}){
  const [browse,setBrowse]=useState(false),[page,setPage]=useState(1);
  const load=useCallback(()=>browse?adminRequest<ListResult>("/api/admin/media?page="+page+"&limit=12"):Promise.resolve({items:[],total:0}),[browse,page]);
  const listing=useLoad(load,locale);
  return <fieldset className="ad-image-picker"><legend>{t(locale,"الصورة (اختياري)","Image (optional)")}</legend>
    {value&&<div className="ad-selected-image"><Image src={mediaPreview(value)} unoptimized width={160} height={120} alt={t(locale,"الصورة المختارة","Selected image")}/><div><strong>{t(locale,"الصورة المختارة","Selected image")}</strong><p className="ad-muted">{t(locale,"يتم ربطها عند حفظ البيانات.","Attached when the record is saved.")}</p><button type="button" onClick={()=>onChange(null)}>{t(locale,"إزالة الصورة من العنصر","Remove from record")}</button></div></div>}
    <UploadImage locale={locale} onPending={onPending} onUploaded={row=>{onChange(str(row.id));listing.refresh();}}/>
    <button type="button" onClick={()=>setBrowse(v=>!v)} aria-expanded={browse}>{browse?t(locale,"إغلاق المكتبة","Close library"):t(locale,"أو اختاري من مكتبة الصور","Or choose from the media library")}</button>
    {browse&&<div className="ad-stack"><Notice locale={locale} {...listing}/>{listing.data&&<>{listing.data.items.length===0?<p className="ad-muted">{t(locale,"لا توجد صور مرفوعة بعد.","No uploaded images yet.")}</p>:<div className="ad-media-grid">{listing.data.items.map(row=><button type="button" className="ad-media-card" key={str(row.id)} aria-pressed={value===str(row.id)} disabled={!row.altAr||!row.altEn} onClick={()=>{onChange(str(row.id));setBrowse(false);}}><Image unoptimized src={mediaPreview(str(row.id))} alt={str(locale==="ar"?row.altAr:row.altEn)||t(locale,"صورة بدون وصف","Image without description")} width={150} height={110}/><span>{str(locale==="ar"?row.altAr:row.altEn)||t(locale,"أضيفي وصفًا في المكتبة أولًا","Add descriptions in the library first")}</span></button>)}</div>}
      <Pager locale={locale} page={page} total={listing.data.total} limit={12} onChange={setPage}/></>}</div>}
  </fieldset>;
}
