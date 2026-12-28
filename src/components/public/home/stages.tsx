"use client";

import {useEffect,useRef,useState} from "react";
import Link from "next/link";
import {LearningIcon} from "./learning-icon";
import {path,queryString,text,type Locale,type Stage} from "@/lib/public/model";
import {advanceTicker} from "@/lib/public/ticker-motion";

// Continuous back-and-forth travel while visible; no cloned links or visible control.
// Respect user input, the focus-only accessible pause control and reduced-motion preference.
const TICKER_SPEED=52; // CSS pixels per second, independent of refresh rate
export function StageTicker({locale,stages}:{locale:Locale;stages:Stage[]}){
  const viewport=useRef<HTMLDivElement>(null);
  const [paused,setPaused]=useState(false);
  const [available,setAvailable]=useState(false);
  useEffect(()=>{
    const el=viewport.current;
    if(!el||!window.IntersectionObserver)return;
    const motion=matchMedia("(prefers-reduced-motion: reduce)");
    const intro=el.closest(".fp-shell")?.querySelector(".intro");
    const extent=()=>Math.max(0,el.scrollWidth-el.clientWidth);
    let frame=0,resumeTimer=0,lastTime:number|null=null,visible=false,holding=false,hovering=false,manual=false,touchPaused=false,disposed=false;
    let position=0,direction:1|-1=locale==="ar"?-1:1;
    let initial=el.dataset.tickerLocale!==locale;
    const resetEdge=()=>{el.scrollLeft=locale==="ar"?extent():0;el.dataset.tickerLocale=locale;};
    if(initial)resetEdge();
    const stop=()=>{cancelAnimationFrame(frame);frame=0;lastTime=null;};
    const eligible=()=>!disposed&&!paused&&!motion.matches&&visible&&!document.hidden&&!holding&&!hovering&&!manual&&!intro?.hasAttribute("open")&&!el.matches(":focus-within")&&extent()>1;
    const tick=(now:number)=>{
      if(!eligible()){stop();return;}
      if(lastTime!==null){
        const next=advanceTicker(position,direction,extent(),TICKER_SPEED*Math.min(now-lastTime,50)/1000);
        position=next.position;direction=next.direction;
        el.scrollLeft=position;
      }
      lastTime=now;frame=requestAnimationFrame(tick);
    };
    const sync=()=>{
      stop();
      if(!eligible())return;
      position=el.scrollLeft;initial=false;
      frame=requestAnimationFrame(tick);
    };
    const measure=()=>{
      setAvailable(!motion.matches&&extent()>1);
      if(initial)resetEdge();
      sync();
    };
    const observer=new IntersectionObserver(entries=>{visible=entries.some(e=>e.isIntersecting);if(!visible&&touchPaused){touchPaused=false;manual=false;}sync();},{threshold:0.1});
    observer.observe(el);
    const resize=new ResizeObserver(measure);
    resize.observe(el);
    if(el.firstElementChild)resize.observe(el.firstElementChild);
    const watch=intro?new MutationObserver(sync):null;
    if(intro)watch?.observe(intro,{attributes:true,attributeFilter:["open"]});
    const cancelResume=()=>{window.clearTimeout(resumeTimer);resumeTimer=0;};
    const brieflyPause=()=>{
      manual=true;stop();cancelResume();
      resumeTimer=window.setTimeout(()=>{manual=false;sync();},1800);
    };
    const pointerDown=(e:PointerEvent)=>{holding=true;manual=true;touchPaused=e.pointerType==="touch"||e.pointerType==="pen";cancelResume();stop();};
    const pointerUp=()=>{if(holding){holding=false;if(!touchPaused)brieflyPause();}};
    const enter=(e:PointerEvent)=>{if(e.pointerType==="mouse"){hovering=true;stop();}};
    const leave=(e:PointerEvent)=>{if(e.pointerType==="mouse"){hovering=false;sync();}};
    const onWheel=(e:WheelEvent)=>{if(Math.abs(e.deltaX)>0||e.shiftKey)brieflyPause();};
    const focusOut=()=>queueMicrotask(sync);
    el.addEventListener("pointerdown",pointerDown);
    window.addEventListener("pointerup",pointerUp);
    window.addEventListener("pointercancel",pointerUp);
    el.addEventListener("pointerenter",enter);
    el.addEventListener("pointerleave",leave);
    el.addEventListener("wheel",onWheel,{passive:true});
    el.addEventListener("focusin",stop);
    el.addEventListener("focusout",focusOut);
    document.addEventListener("visibilitychange",sync);
    motion.addEventListener("change",measure);
    measure();
    return()=>{disposed=true;stop();cancelResume();observer.disconnect();resize.disconnect();watch?.disconnect();el.removeEventListener("pointerdown",pointerDown);window.removeEventListener("pointerup",pointerUp);window.removeEventListener("pointercancel",pointerUp);el.removeEventListener("pointerenter",enter);el.removeEventListener("pointerleave",leave);el.removeEventListener("wheel",onWheel);el.removeEventListener("focusin",stop);el.removeEventListener("focusout",focusOut);document.removeEventListener("visibilitychange",sync);motion.removeEventListener("change",measure);};
  },[locale,stages.length,paused]);
  if(!stages.length)return null;
  return <section className="stage-strip" aria-label={text(locale,"المراحل الدراسية","Educational stages")}>
    <div className="shell ticker-shell">
      <div className="ticker-viewport" ref={viewport} dir="ltr">
        <div className="stages" dir={locale==="ar"?"rtl":"ltr"}>{stages.map(s=><Link key={s.id} className="stage-step" href={path(locale,"courses")+"?"+queryString({stageId:s.id})}>
          <span className="stage-icon" aria-hidden="true"><LearningIcon kind={s.code??"primary"}/></span><span>{s.name}</span>
        </Link>)}</div>
      </div>
      <button type="button" hidden={!available} className="ticker-motion-accessible" onClick={()=>setPaused(p=>!p)}>{paused?text(locale,"تشغيل الحركة","Resume motion"):text(locale,"إيقاف الحركة","Pause motion")}</button>
    </div>
  </section>;
}
