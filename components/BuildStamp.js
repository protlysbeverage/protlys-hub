'use client';
import {useEffect,useRef,useState} from 'react';
export default function BuildStamp(){
  const [v,setV]=useState(null);
  const pressTimer=useRef(null);
  const longPressTriggered=useRef(false);
  useEffect(()=>{
    let active=true;
    fetch('/version.json',{cache:'no-store'})
      .then(r=>r.ok?r.json():null)
      .then(value=>{if(active)setV(value)})
      .catch(()=>{});
    return()=>{active=false;if(pressTimer.current)window.clearTimeout(pressTimer.current)};
  },[]);
  const clearPress=()=>{
    if(pressTimer.current){window.clearTimeout(pressTimer.current);pressTimer.current=null;}
  };
  const startPress=()=>{
    clearPress();
    longPressTriggered.current=false;
    pressTimer.current=window.setTimeout(()=>{
      longPressTriggered.current=true;
      window.ProtlysNative?.openStepDebug?.();
    },750);
  };
  const openDebug=()=>window.ProtlysNative?.openStepDebug?.();
  return <div
    aria-label="Application version. Long press for step diagnostics."
    title="Long press for step diagnostics"
    role="button"
    tabIndex={0}
    onPointerDown={startPress}
    onPointerUp={clearPress}
    onPointerCancel={clearPress}
    onPointerLeave={clearPress}
    onContextMenu={event=>event.preventDefault()}
    onKeyDown={event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();openDebug();}}}
    style={{fontSize:10,lineHeight:1.4,color:'var(--ink-45)',margin:0,padding:'2px 8px',textAlign:'center',fontVariantNumeric:'tabular-nums',overflowWrap:'anywhere',touchAction:'pan-y',userSelect:'none'}}
  >
    v{v?.shortSha||'local'} · {v?.buildDate||'local'}
  </div>;
}
