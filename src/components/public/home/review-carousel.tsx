"use client";
import {useState} from "react";
import {Media} from "@/components/public/primitives";
import {text,type Locale,type PublicImage} from "@/lib/public/model";
export function ReviewCarousel({locale,items}:{locale:Locale;items:{id:string;firstName:string|null;text:string;image?:PublicImage|null}[]}){
  const [index,setIndex]=useState(0);
  const review=items[index%Math.max(1,items.length)];
  if(!review)return null;
  return <div className="review-box"><span className="quote-mark" aria-hidden="true">“</span><figure aria-live="polite" className="review-content"><Media image={review.image}/><blockquote key={review.id} className="fp-copy">{review.text}</blockquote>{review.firstName&&<figcaption>{review.firstName}</figcaption>}</figure>{items.length>1&&<div className="review-controls"><button type="button" className="icon-button" onClick={()=>setIndex(i=>(i+items.length-1)%items.length)} aria-label={text(locale,"الرأي السابق","Previous review")}>‹</button><span>{index+1} / {items.length}</span><button type="button" className="icon-button" onClick={()=>setIndex(i=>(i+1)%items.length)} aria-label={text(locale,"الرأي التالي","Next review")}>›</button></div>}</div>;
}
