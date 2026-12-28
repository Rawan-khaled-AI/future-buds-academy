"use client";
import {useLocale} from "next-intl";
export default function PublicError({reset}:{error:Error&{digest?:string};reset:()=>void}){
  const ar=useLocale()==="ar";
  return <section className="page-shell" role="alert"><h1>{ar?"الخدمة غير متاحة مؤقتًا":"Temporarily unavailable"}</h1><p>{ar?"يرجى المحاولة مرة أخرى لاحقًا.":"Please try again later."}</p><button className="button outline" type="button" onClick={reset}>{ar?"إعادة المحاولة":"Retry"}</button></section>;
}
