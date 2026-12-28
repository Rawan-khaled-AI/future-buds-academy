"use client";

import {usePathname} from "next/navigation";
import {useEffect,useRef,useState,type ReactNode} from "react";
import {LogoAssembly} from "./logo-assembly";
import {text,type Locale} from "@/lib/public/model";
import "./logo-reveal.css";

export function LogoIntro({locale}:{locale:Locale}){
  const dialog=useRef<HTMLDialogElement>(null);
  const [run,setRun]=useState(0);
  useEffect(()=>{
    const element=dialog.current;
    if(!element)return;
    const media=window.matchMedia("(prefers-reduced-motion: reduce)");
    let seen=false;
    try {seen=sessionStorage.getItem("future-buds-logo-v2")==="1";}catch { /* Storage may be unavailable. Continue without persistence. */ }
    if(media.matches||seen&&run===0)return;
    const close=()=>{
      if(element.open)element.close();
      try {sessionStorage.setItem("future-buds-logo-v2","1");}catch { /* Storage may be unavailable. Continue without persistence. */ }
    };
    // The first visit on a phone gets the same choreography at a faster pace.
    // Explicit replay and desktop retain the original cinematic duration.
    const compact=run===0&&window.matchMedia("(max-width: 850px)").matches;
    element.dataset.compact=compact?"true":"false";
    if(!element.open)element.showModal();
    const timer=window.setTimeout(close,compact?1700:3100);
    const reduce=()=>{if(media.matches)close();};
    media.addEventListener("change",reduce);
    return ()=>{clearTimeout(timer);media.removeEventListener("change",reduce);if(element.open)element.close();};
  },[run]);
  useEffect(()=>{
    const replay=()=>setRun(n=>n+1);
    window.addEventListener("future-buds-replay",replay);
    return()=>window.removeEventListener("future-buds-replay",replay);
  },[]);
  return <dialog ref={dialog} className="intro" aria-label={text(locale,"افتتاحية أكاديمية براعم المستقبل","Future Buds Academy introduction")} onCancel={()=>{try{sessionStorage.setItem("future-buds-logo-v2","1");}catch { /* Storage may be unavailable. Continue without persistence. */ }}}>
    <div key={run} className="intro-inner cinematic-intro"><div className="cinematic-backdrop"/><div className="cinematic-halo"/><div className="cinematic-orbits"><i/><i/><i/></div><div className="cinematic-film"><LogoAssembly/></div></div>
    <button type="button" className="skip" onClick={()=>{try{sessionStorage.setItem("future-buds-logo-v2","1");}catch { /* Storage may be unavailable. Continue without persistence. */ }dialog.current?.close();}}>{text(locale,"تخطّي الافتتاحية","Skip intro")}</button>
  </dialog>;
}

export function ReplayIntro({locale}:{locale:Locale}){
  const pathname=usePathname();
  if(pathname!=="/"+locale&&pathname!=="/"+locale+"/")return null;
  return <button type="button" className="text-button replay-intro" onClick={()=>window.dispatchEvent(new Event("future-buds-replay"))}>{text(locale,"إعادة تشغيل الافتتاحية","Replay intro")}</button>;
}

export function Reveal({children,className="",direction="up"}:{children:ReactNode;className?:string;direction?:"up"|"start"|"end"}){
  const ref=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const element=ref.current;
    if(!element||!window.IntersectionObserver||matchMedia("(prefers-reduced-motion: reduce)").matches)return;
    // Keep content readable before JS. Once a card enters view, CSS interpolates
    // a bounded offset back to its actual layout position.
    const observer=new IntersectionObserver(entries=>{
      if(entries.some(e=>e.isIntersecting)){element.classList.add("motion-entered");observer.disconnect();}
    },{threshold:.12});
    observer.observe(element);
    return()=>observer.disconnect();
  },[]);
  return <div ref={ref} className={"reveal "+className} data-direction={direction}>{children}</div>;
}

export function Parallax({children}:{children:ReactNode}){
  const ref=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const element=ref.current;
    if(!element||!matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches)return;
    let frame=0;
    const move=(e:PointerEvent)=>{
      if(frame)cancelAnimationFrame(frame);
      frame=requestAnimationFrame(()=>{
        const rect=element.getBoundingClientRect();
        element.style.setProperty("--tilt-x",((e.clientY-rect.top)/rect.height-.5)*-5+"deg");
        element.style.setProperty("--tilt-y",((e.clientX-rect.left)/rect.width-.5)*5+"deg");
      });
    };
    const reset=()=>{cancelAnimationFrame(frame);element.style.removeProperty("--tilt-x");element.style.removeProperty("--tilt-y");};
    element.addEventListener("pointermove",move);element.addEventListener("pointerleave",reset);
    return()=>{reset();element.removeEventListener("pointermove",move);element.removeEventListener("pointerleave",reset);};
  },[]);
  return <div ref={ref} className="parallax">{children}</div>;
}

export function Words({value,delay=0,quick=false}:{value:string;delay?:number;quick?:boolean}){
  const ref=useRef<HTMLSpanElement>(null);
  useEffect(()=>{
    const element=ref.current;
    if(!element||!window.IntersectionObserver||matchMedia("(prefers-reduced-motion: reduce)").matches)return;
    let visible=false,done=false,frame=0;
    const intro=element.closest(".fp-shell")?.querySelector(".intro");
    const play=()=>{
      cancelAnimationFrame(frame);
      // The introductory dialog may open after hydration. Wait until it closes
      // before starting the hero words, not while the text is covered.
      frame=requestAnimationFrame(()=>{
        if(done||!visible||intro?.hasAttribute("open"))return;
        done=true;element.classList.add("words-active");observer.disconnect();watch?.disconnect();
      });
    };
    const observer=new IntersectionObserver(entries=>{visible=entries.some(e=>e.isIntersecting);play();},{threshold:0.08});
    const watch=intro?new MutationObserver(play):null;
    if(intro)watch?.observe(intro,{attributes:true,attributeFilter:["open"]});
    observer.observe(element);
    return()=>{done=true;cancelAnimationFrame(frame);observer.disconnect();watch?.disconnect();};
  },[value,delay]);
  let index=0;
  return <span ref={ref} className={"word-line"+(quick?" word-line-quick":"")}>{(value.match(/\S+|\s+/g)??[]).map((part,i)=>/^\s+$/.test(part)?part:<span key={i} className="word" style={{animationDelay:Math.min(delay+index++*(quick?45:95),quick?540:2100)+"ms"}}>{part}</span>)}</span>;
}
