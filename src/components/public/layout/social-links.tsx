import {text,type Locale} from "@/lib/public/model";

const paths:Record<string,string>={
  whatsapp:"M20 11.5a8 8 0 0 1-11.8 7L4 20l1.4-4.1A8 8 0 1 1 20 11.5ZM9 8l1.4 2.2-1 1c1.2 2.1 2.4 3 4.3 3.7l.9-1.4 2.4 1.1c-.2 1.5-1.4 2-2.7 1.7-3.7-.9-6.3-3.6-7.1-6.2C6.8 8.7 7.6 8 9 8Z",
  facebook:"M14 21v-8h3l.5-3H14V8.5c0-1 .3-1.5 1.7-1.5H18V4h-3c-3 0-4.5 1.8-4.5 4.5V10H8v3h2.5v8",
  instagram:"M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4ZM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm5.5-1.5h.01",
  phone:"M5 3h4l2 5-3 2a15 15 0 0 0 6 6l2-3 5 2v4a2 2 0 0 1-2 2C10 21 3 14 3 5a2 2 0 0 1 2-2Z",
  email:"M3 5h18v14H3Zm0 1 9 7 9-7",
  youtube:"M4 6h16a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Zm6 3v6l5-3Z",
  telegram:"m3 10 18-7-4 18-6-5-3 3 1-7 12-9M9 12 3 10",
  tiktok:"M14 3v13a4 4 0 1 1-4-4m4-9c0 4 3 6 6 6",
  linkedin:"M5 9v11M5 5h.01M10 20V9m0 4c0-5 8-5 8 0v7",
  x:"M4 4h4l12 16h-4ZM20 4 4 20"
};
export type ContactLinks={phone?:string|null;email?:string|null};
export function SocialLinks({locale,contact,socials=[],whatsapp,onlyWhatsApp=false}:{locale:Locale;contact?:ContactLinks|null;socials?:{platform:string;url:string}[];whatsapp?:string|null;onlyWhatsApp?:boolean}){
  const links=[...(whatsapp?[{platform:"whatsapp",url:whatsapp,label:"WhatsApp"}]:[]),...(!onlyWhatsApp?[
    ...socials.map(s=>({...s,label:s.platform==="x"?"X":s.platform[0].toUpperCase()+s.platform.slice(1)})),
    ...(contact?.phone?[{platform:"phone",url:"tel:"+contact.phone,label:text(locale,"اتصال هاتفي","Phone")}]:[]),
    ...(contact?.email?[{platform:"email",url:"mailto:"+contact.email,label:text(locale,"البريد الإلكتروني","Email")}]:[])
  ]:[])];
  if(!links.length)return null;
  return <div className="social-links" aria-label={text(locale,"وسائل التواصل","Contact channels")}>{links.map(l=><a key={l.platform} href={l.url} aria-label={l.label} title={l.label} className="social-icon" data-platform={l.platform} target={l.url.startsWith("https:")?"_blank":undefined} rel={l.url.startsWith("https:")?"noopener noreferrer":undefined}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[l.platform]??paths.email}/></svg></a>)}</div>;
}
