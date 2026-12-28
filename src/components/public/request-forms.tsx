"use client";
import {useRef,useState,type FormEvent} from "react";
import {eligibleGrades,matchesAge,path,phone,text,validPhone,type Locale,type Policy,type Taxonomy,type Course} from "@/lib/public/model";
import {submit,type Payload,type SubmissionResource} from "@/lib/public/submission";

function useSubmission(locale:Locale,resource:SubmissionResource,onConflict:()=>Promise<void>,onLock?:(value:"busy"|"uncertain"|"idle")=>void) {
  const pending=useRef(false);
  const frozen=useRef<Payload|null>(null);
  const [busy,setBusy]=useState(false);
  const [uncertain,setUncertain]=useState(false);
  const [saved,setSaved]=useState(false);
  const [message,setMessage]=useState("");
  async function send(data?:Payload) {
    if(pending.current||saved)return;
    if(!frozen.current&&!data)return;
    if(!frozen.current) {
      try {frozen.current={...data,requestToken:crypto.randomUUID()};}
      catch {setMessage(text(locale,"لا يمكن الإرسال من اتصال غير آمن.","A secure connection is required."));return;}
    }
    const wasUncertain=uncertain;let keepLocked=false;
    pending.current=true;onLock?.("busy");setBusy(true);setMessage("");
    try {
      const r=await submit(resource,frozen.current);
      if(r.kind==="saved"){frozen.current=null;setSaved(true);setUncertain(false);return;}
      if(r.kind==="uncertain"||wasUncertain){
        keepLocked=true;setUncertain(true);setMessage(text(locale,"لم نتأكد من نتيجة الإرسال. أعد محاولة نفس الطلب دون تعديل لتجنب التكرار.","The result is unconfirmed. Retry the same request without editing to avoid duplicates."));return;
      }
      frozen.current=null;setUncertain(false);
      if(r.status===409){
        setMessage(text(locale,"تغيرت البيانات أو سياسة الخصوصية. راجعها قبل المحاولة مرة أخرى.","Content or privacy notice may have changed. Review it before retrying."));
        await onConflict();
      } else setMessage(r.status===429?text(locale,"محاولات كثيرة. انتظر 10 دقائق ثم حاول مرة أخرى.","Too many attempts. Wait 10 minutes, then retry."):text(locale,"تعذر قبول الطلب. راجع البيانات أو حاول لاحقًا.","The request was not accepted. Check your details or try later."));
    } finally {pending.current=false;setBusy(false);onLock?.(keepLocked?"uncertain":"idle");}
  }
  return {send,busy,uncertain,saved,message,setMessage};
}
function usePolicy(locale:Locale,initial:Policy|null) {
  const [policy,setPolicy]=useState(initial);
  const [consent,setConsent]=useState(false);
  const [available,setAvailable]=useState(!!initial);
  async function refresh() {
    setConsent(false);setAvailable(false);
    try {
      const r=await fetch("/api/public/requests/privacy?locale="+locale,{cache:"no-store",credentials:"same-origin",redirect:"error",signal:AbortSignal.timeout(10000)});
      if(r.ok){const data=await r.json() as {policy:Policy|null};if(data.policy){setPolicy(data.policy);setAvailable(true);}}
    } catch { /* fail closed, no submissions until refresh succeeds */ }
  }
  return {policy,consent,setConsent,refresh,available};
}
function Notice({locale,policy}:{locale:Locale;policy:Policy}) {
  return <details className="fp-privacy-notice">
    <summary><span className="privacy-shield" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3 4 6v6c0 5 4 8 8 9 4-1 8-4 8-9V6l-8-3Z"/><path d="m9 12 2 2 4-4"/></svg></span><span>{text(locale,"قراءة سياسة الخصوصية","Read privacy notice")}</span><span className="privacy-chevron" aria-hidden="true"/></summary>
    <div className="privacy-scroll" role="region" aria-label={text(locale,"نص سياسة الخصوصية","Privacy notice text")} tabIndex={0}><p className="fp-copy">{policy.policyText}</p></div>
    <a className="privacy-full-link" href={path(locale,"privacy")} target="_blank" rel="noopener noreferrer">{text(locale,"عرض السياسة كاملة في تبويب جديد","Read the full policy in a new tab")} <span aria-hidden="true">↗</span></a>
  </details>;
}
function MissingPolicy({locale}:{locale:Locale}) {
  return <p role="status">{text(locale,"التسجيل والاستفسارات غير متاحين حاليًا حتى نشر سياسة الخصوصية. يمكن استخدام وسائل التواصل المتاحة.","Requests are temporarily unavailable until the privacy notice is published. Use any available contact method.")}</p>;
}
function Confirmation({locale,registration}:{locale:Locale;registration:boolean}) {
  return <section role="status"><h2>{text(locale,"تم استلام طلبك","Your request was received")}</h2><p>{registration?text(locale,"شكرًا لثقتكم في أكاديمية براعم المستقبل. سيتواصل معكم فريقنا عبر رقم الواتساب المسجّل لتأكيد المرحلة والمادة وتنسيق الحصة التجريبية. الطلب لا يُعدّ تأكيدًا للحجز.","Thank you for trusting Future Buds Academy. Our team will contact you via the registered WhatsApp number to confirm the stage and subject and arrange a trial lesson. This is not a confirmed booking."):text(locale,"تم حفظ استفسارك.","Your inquiry has been saved.")}</p><a href={path(locale)}>{text(locale,"الرئيسية","Home")}</a></section>;
}
function SubmissionFeedback({locale,state}:{locale:Locale;state:ReturnType<typeof useSubmission>}) {
  return <>{state.message&&<p role="alert">{state.message}</p>}{state.uncertain&&!state.busy&&<button type="button" onClick={()=>void state.send()}>{text(locale,"إعادة محاولة نفس الطلب","Retry the same request")}</button>}</>;
}
const val=(data:FormData,key:string)=>String(data.get(key)??"").trim();
function validOptionalPhone(v:string){return !v||validPhone(v);}
function PhoneField({locale,name,label,required=false}:{locale:Locale;name:string;label:string;required?:boolean}) {
  return <label>{label}<input name={name} type="tel" dir="ltr" autoComplete="off" maxLength={32} required={required} placeholder="+971…"/><small>{text(locale,"بالصيغة الدولية مع رمز الدولة","International format with country code")}</small></label>;
}

export function RegistrationForm({locale,taxonomy,course,initialPolicy,onLock}:{locale:Locale;taxonomy:Taxonomy;course:Course|null;initialPolicy:Policy|null;onLock?:(value:"busy"|"uncertain"|"idle")=>void}) {
  const privacy=usePolicy(locale,initialPolicy);
  const state=useSubmission(locale,"registrations",privacy.refresh,onLock);
  const [selectedCourse,setSelectedCourse]=useState(course);
  const stages=taxonomy.stages.filter(s=>!selectedCourse||selectedCourse.stages.some(c=>c.id===s.id));
  const [stageId,setStageId]=useState(stages.length===1?stages[0].id:"");
  const [gradeId,setGradeId]=useState("");
  const [age,setAge]=useState("");
  const [actor,setActor]=useState<"GUARDIAN"|"ADULT_LEARNER">("GUARDIAN");
  const stage=stages.find(s=>s.id===stageId);
  const grades=stage?eligibleGrades(stage,selectedCourse):[];
  const adult=Number(age)>=18&&!!privacy.policy?.adultConsentText;
  const consentText=actor==="ADULT_LEARNER"?privacy.policy?.adultConsentText:privacy.policy?.guardianConsentText;
  function onSubmit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    if(!privacy.policy||!privacy.available||!privacy.consent||!consentText||state.uncertain||state.busy)return;
    const d=new FormData(e.currentTarget),years=Number(age);
    const guardianPhone=phone(val(d,"guardianPhone")),whatsappPhone=phone(val(d,"whatsappPhone"));
    if(!val(d,"studentName")||!stage||!matchesAge(years,selectedCourse)||(stage.grades.length>0&&!grades.some(g=>g.id===gradeId))||!validPhone(whatsappPhone)||!validPhone(guardianPhone)||(actor==="ADULT_LEARNER"&&!adult)){
      state.setMessage(text(locale,"راجع العمر والمرحلة والصف وأرقام التواصل.","Check age, stage, grade and contact numbers."));return;
    }
    void state.send({locale,studentName:val(d,"studentName"),ageYears:years,ageGroup:null,stageId,gradeId:gradeId||null,courseId:selectedCourse?.id??null,guardianName:val(d,"guardianName")||null,guardianPhone,whatsappPhone,notes:val(d,"notes")||null,consentVersion:privacy.policy.version,consentActor:actor,consentAccepted:true});
  }
  if(state.saved)return <Confirmation locale={locale} registration/>;
  if(!privacy.policy)return <><MissingPolicy locale={locale}/><SubmissionFeedback locale={locale} state={state}/><button type="button" onClick={()=>void privacy.refresh()}>{text(locale,"إعادة التحقق","Check again")}</button></>;
  if(!stages.length)return <p role="status">{text(locale,"لا توجد مرحلة متاحة للتسجيل حاليًا.","No educational stage is currently available for registration.")}</p>;
  return <form method="post" className="fp-form registration-form" onSubmit={onSubmit}>
    <fieldset disabled={state.busy||state.uncertain}>
      <legend className="registration-legend">{text(locale,"بيانات طلب التسجيل","Registration details")}</legend>
      <p className="registration-hint">{text(locale,"يرجى تعبئة البيانات المطلوبة، والحقول المكتوب عليها اختياري يمكنك تركها فارغة.","Complete the required details. Fields marked optional can be left blank.")}</p>
      {selectedCourse?<div className="registration-course"><div><small>{text(locale,"الكورس المختار","Selected course")}</small><strong>{selectedCourse.title}</strong><p>{text(locale,"تظهر المراحل والصفوف المتاحة لهذا الكورس فقط.","Only the stages and grades available for this course are shown.")}</p></div><button type="button" onClick={()=>{setSelectedCourse(null);setStageId("");setGradeId("");}}>{text(locale,"تسجيل عام بدلًا منه","General registration instead")}</button></div>:<p className="registration-hint"><a className="inline-link" href={path(locale,"courses")}>{text(locale,"اختيار كورس من القائمة (اختياري)","Choose a course from the catalogue (optional)")}</a></p>}
      <section className="registration-group" aria-labelledby="student-details-heading">
        <h3 id="student-details-heading">{text(locale,"بيانات الطالب","Student details")}</h3>
        <div className="registration-grid">
          <label>{text(locale,"اسم الطالب","Student name")}<input name="studentName" required maxLength={160} autoComplete="off" placeholder={text(locale,"الاسم الكامل","Full name")}/></label>
          <label>{text(locale,"العمر بالسنوات","Age in years")}<input type="number" required min={selectedCourse?.ageMin??4} max={selectedCourse?.ageMax??120} step={1} value={age} placeholder={text(locale,"مثال: 10","Example: 10")} onChange={e=>{setAge(e.target.value);privacy.setConsent(false);if(Number(e.target.value)<18)setActor("GUARDIAN");}}/></label>
          <label>{text(locale,"المرحلة الدراسية","Education stage")}<select name="stageId" required value={stageId} onChange={e=>{setStageId(e.target.value);setGradeId("");}}><option value="">{text(locale,"اختر المرحلة","Select stage")}</option>{stages.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
          <label>{text(locale,"الصف الدراسي","Grade")}<select name="gradeId" disabled={!stage||!stage.grades.length} required={!!stage?.grades.length} value={gradeId} onChange={e=>setGradeId(e.target.value)}><option value="">{!stage?text(locale,"اختر المرحلة أولًا","Select a stage first"):stage.grades.length?text(locale,"اختر الصف","Select grade"):text(locale,"لا ينطبق على هذه المرحلة","Not applicable to this stage")}</option>{grades.map(g=><option key={g.id} value={g.id}>{g.name}</option>)}</select></label>
        </div>
      </section>
      <section className="registration-group" aria-labelledby="contact-details-heading">
        <h3 id="contact-details-heading">{text(locale,"بيانات التواصل","Contact details")}</h3>
        <div className="registration-grid">
          <label>{text(locale,"اسم ولي الأمر (اختياري)","Guardian name (optional)")}<input name="guardianName" maxLength={160} autoComplete="off"/></label>
          <PhoneField locale={locale} name="guardianPhone" label={text(locale,"رقم هاتف ولي الأمر أو الطالب البالغ (إجباري)","Guardian or adult learner phone (required)")} required/>
          <div className="registration-wide"><PhoneField locale={locale} name="whatsappPhone" label={text(locale,"رقم واتساب للتواصل (إجباري)","WhatsApp contact number (required)")} required/><small>{text(locale,"يمكن استخدام نفس رقم الهاتف إذا كان مسجّلًا في واتساب.","You can use the same phone number if it is registered on WhatsApp.")}</small></div>
          <label className="registration-wide">{text(locale,"ملاحظات (اختياري)","Notes (optional)")}<textarea name="notes" maxLength={1000} rows={3}/></label>
        </div>
      </section>
      <section className="registration-group" aria-labelledby="consent-heading">
        <h3 id="consent-heading">{text(locale,"الخصوصية والموافقة","Privacy and consent")}</h3>
        <label>{text(locale,"مقدم الموافقة","Consent given by")}<select value={actor} onChange={e=>{setActor(e.target.value==="ADULT_LEARNER"?"ADULT_LEARNER":"GUARDIAN");privacy.setConsent(false);}}><option value="GUARDIAN">{text(locale,"ولي الأمر","Guardian")}</option>{adult&&<option value="ADULT_LEARNER">{text(locale,"الطالب البالغ","Adult learner")}</option>}</select></label>
        <Notice locale={locale} policy={privacy.policy}/>
        {consentText&&<label className="fp-check"><input type="checkbox" required checked={privacy.consent} onChange={e=>privacy.setConsent(e.target.checked)}/><span className="fp-copy">{consentText}</span></label>}
      </section>
      <button className="registration-submit" type="submit" disabled={!privacy.available||!privacy.consent||!consentText}>{state.busy?text(locale,"جارٍ الإرسال…","Submitting…"):text(locale,"إرسال طلب التسجيل","Submit registration request")}</button>
    </fieldset>
    <SubmissionFeedback locale={locale} state={state}/>{!privacy.available&&<button type="button" onClick={()=>void privacy.refresh()}>{text(locale,"إعادة تحميل سياسة الخصوصية","Reload privacy notice")}</button>}
  </form>;
}

export function InquiryForm({locale,initialPolicy,onLock}:{locale:Locale;initialPolicy:Policy|null;onLock?:(value:"busy"|"uncertain"|"idle")=>void}) {
  const privacy=usePolicy(locale,initialPolicy);
  const state=useSubmission(locale,"inquiries",privacy.refresh,onLock);
  function onSubmit(e:FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if(!privacy.policy||!privacy.available||!privacy.consent||state.busy||state.uncertain)return;
    const d=new FormData(e.currentTarget),p=phone(val(d,"phone")),w=phone(val(d,"whatsappPhone"));
    if(!val(d,"name")||!val(d,"topic")||!val(d,"message")||!validPhone(p)||!validOptionalPhone(w)){state.setMessage(text(locale,"راجع صيغة أرقام التواصل.","Check the contact number format."));return;}
    void state.send({locale,name:val(d,"name"),topic:val(d,"topic"),message:val(d,"message"),phone:p,whatsappPhone:w||null});
  }
  if(state.saved)return <Confirmation locale={locale} registration={false}/>;
  if(!privacy.policy)return <><MissingPolicy locale={locale}/><SubmissionFeedback locale={locale} state={state}/><button type="button" onClick={()=>void privacy.refresh()}>{text(locale,"إعادة التحقق","Check again")}</button></>;
  return <form method="post" className="fp-form" onSubmit={onSubmit}><fieldset disabled={state.busy||state.uncertain}>
    <legend>{text(locale,"إرسال استفسار","Send an inquiry")}</legend>
    <label>{text(locale,"الاسم","Name")}<input name="name" maxLength={160} required autoComplete="off"/></label>
    <label>{text(locale,"موضوع الاستفسار","Topic")}<input name="topic" maxLength={200} required/></label>
    <label>{text(locale,"الرسالة","Message")}<textarea name="message" maxLength={4000} required rows={5}/></label>
    <PhoneField locale={locale} name="phone" label={text(locale,"رقم الهاتف (إجباري)","Phone (required)")} required/>
    <PhoneField locale={locale} name="whatsappPhone" label={text(locale,"رقم واتساب (اختياري)","WhatsApp (optional)")}/>
    <Notice locale={locale} policy={privacy.policy}/>
    <label className="fp-check"><input required type="checkbox" checked={privacy.consent} onChange={e=>privacy.setConsent(e.target.checked)}/>{text(locale,"اطلعت على سياسة الخصوصية","I have read the privacy notice")}</label>
    <button type="submit" disabled={!privacy.available||!privacy.consent}>{state.busy?text(locale,"جارٍ الإرسال…","Submitting…"):text(locale,"إرسال الاستفسار","Send inquiry")}</button>
  </fieldset><SubmissionFeedback locale={locale} state={state}/>{!privacy.available&&<button type="button" onClick={()=>void privacy.refresh()}>{text(locale,"إعادة تحميل سياسة الخصوصية","Reload privacy notice")}</button>}</form>;
}
