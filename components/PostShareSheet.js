'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { toBlob } from 'html-to-image';
import QRCode from 'qrcode';
import PostShareCard from './PostShareCard';

const THEMES=['dark','light','surface'];
const LABELS={dark:'Dark',light:'Light',surface:'Surface'};

async function assetDataUrl(path){
  const r=await fetch(path,{cache:'force-cache'});
  if(!r.ok) throw new Error('Unable to load '+path);
  const blob=await r.blob();
  return await new Promise((resolve,reject)=>{const f=new FileReader();f.onload=()=>resolve(f.result);f.onerror=reject;f.readAsDataURL(blob)});
}
async function waitImages(node){
  await Promise.all([...node.querySelectorAll('img')].map(async img=>{
    if(img.decode) try{await img.decode();return}catch{}
    if(img.complete)return;
    await new Promise(resolve=>{img.addEventListener('load',resolve,{once:true});img.addEventListener('error',resolve,{once:true})});
  }));
}
function publicUrl(postId){
  return `https://hub.protlys.com/p/${postId}?utm_source=share&utm_medium=card&utm_campaign=post`;
}

export default function PostShareSheet({open,onClose,post,replies=[],currentUserId=null}){
  const [mounted,setMounted]=useState(false);
  const [theme,setTheme]=useState('dark');
  const [assets,setAssets]=useState({});
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  const [cardHeight,setCardHeight]=useState(0);
  const previewRef=useRef(null);
  const cardRef=useRef(null);
  const exportCacheRef=useRef(null);

  useEffect(()=>setMounted(true),[]);
  useEffect(()=>{
    if(!open)return;
    setTheme(document.documentElement.dataset.theme==='dark'?'dark':'light');
    setBusy(false);setMessage('');
    (async()=>{
      try{
        const [dark,light,qr]=await Promise.all([
          assetDataUrl('/protlys-logo-dark.png'),
          assetDataUrl('/protlys-logo-exact.png'),
          QRCode.toDataURL(publicUrl(post.id),{margin:1,width:220,errorCorrectionLevel:'M',color:{dark:'#111111',light:'#FFFFFF'}})
        ]);
        setAssets({dark,light,surface:dark,qr});
      }catch(e){console.error('[Protlys Post Share]',e);setMessage('Some share assets could not be loaded.')}
    })();
    const old=document.body.style.overflow;document.body.style.overflow='hidden';
    return()=>{document.body.style.overflow=old};
  },[open,post?.id]);

  useEffect(()=>{
    if(!open)return;
    const measure=()=>{
      const node=cardRef.current?.querySelector('[data-protlys-post-card="true"]');
      if(node)setCardHeight(Math.ceil(node.getBoundingClientRect().height));
    };
    measure();
    const raf=requestAnimationFrame(measure);
    const ro=typeof ResizeObserver!=='undefined'&&cardRef.current?new ResizeObserver(measure):null;
    ro?.observe(cardRef.current);
    return()=>{cancelAnimationFrame(raf);ro?.disconnect()};
  },[open,theme,assets]);

  const availableHeight=()=>Math.max(180,(window.innerHeight-56-48-124-24));
  const scale=typeof window==='undefined'?1:Math.max(0.3,Math.min(1,(window.innerWidth-32)/360,availableHeight()/(Math.max(cardHeight,1))));
  
  async function exportBlob(){
    const cacheKey=String(post?.id||'')+'|'+theme+'|'+cardHeight;
    if(exportCacheRef.current?.key===cacheKey)return exportCacheRef.current.blob;
    const source=cardRef.current?.querySelector('[data-protlys-post-card="true"]');
    if(!source)throw new Error('Post card is not mounted.');
    const holder=document.createElement('div');
    holder.style.cssText='position:fixed;left:-30000px;top:0;width:360px;overflow:hidden;pointer-events:none;opacity:1;';
    const clone=source.cloneNode(true);
    clone.style.transform='none';clone.style.width='360px';clone.style.maxWidth='360px';
    holder.appendChild(clone);document.body.appendChild(holder);
    try{
      await document.fonts?.ready;await waitImages(clone);
      const measured=Math.ceil(clone.getBoundingClientRect().height);
      const height=Math.min(1600,Math.max(1,measured));
      const rendered=await toBlob(clone,{cacheBust:true,pixelRatio:3,width:360,height,style:{width:'360px',transform:'none'}});
      if(!rendered)throw new Error('PNG export returned an empty image.');
      const png=rendered.type==='image/png'?rendered:new Blob([rendered],{type:'image/png'});
      exportCacheRef.current={key:cacheKey,blob:png};
      return png;
    }finally{holder.remove()}
  }
  useEffect(()=>{
    if(!open||!assets.qr||!cardHeight)return;
    let cancelled=false;
    const frame=requestAnimationFrame(()=>{if(!cancelled)exportBlob().catch(error=>console.error('[Protlys Post Share] pre-render failed',error));});
    return()=>{cancelled=true;cancelAnimationFrame(frame)};
  },[open,theme,assets,cardHeight,post?.id]);

  async function blobToBase64(blob) {
    return await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const value = String(reader.result || '');
        const comma = value.indexOf(',');
        resolve(comma >= 0 ? value.slice(comma + 1) : value);
      };
      reader.onerror = () => reject(reader.error || new Error('Could not prepare image.'));
      reader.readAsDataURL(blob);
    });
  }

  async function share(){
    if(busy)return;setBusy(true);setMessage('');
    try{
      const blob=await exportBlob();
      const native=window.ProtlysNative||window.ProtlysAndroid;
      if(window.ProtlysNative?.shareImage || window.ProtlysAndroid?.shareImage){
        const encoded=await blobToBase64(blob);
        const result=await native.shareImage(encoded,'image/png','Protlys post', 'See this post on Protlys: '+publicUrl(post.id));if(result===false)throw new Error('Native sharing is unavailable.');
      }else{
        const file=new File([blob],'protlys-post-card.png',{type:'image/png'});
        if(navigator.share&&(!navigator.canShare||navigator.canShare({files:[file]})))await navigator.share({files:[file],title:'Protlys post',text:'See this post on Protlys.',url:publicUrl(post.id)});
        else{const u=URL.createObjectURL(blob);const a=document.createElement('a');a.href=u;a.download='protlys-post-card.png';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000)}
      }
    }catch(e){if(e?.name!=='AbortError')setMessage('Could not share the card.')}finally{setBusy(false)}
  }
  async function save(){
    if(busy)return;setBusy(true);setMessage('');
    try{
      const blob=await exportBlob();
      const native=window.ProtlysNative||window.ProtlysAndroid;
      if(window.ProtlysNative?.saveImage || window.ProtlysAndroid?.saveImage){
        const encoded=await blobToBase64(blob);
        const result=await native.saveImage(encoded,'protlys-post-card.png','image/png');if(result===false)throw new Error('Native image saving is unavailable.');
        setMessage('Image saved to Pictures/Protlys.');
      }else{
        const u=URL.createObjectURL(blob);const a=document.createElement('a');a.href=u;a.download='protlys-post-card.png';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);setMessage('Image saved.');
      }
    }catch{setMessage('Could not save the card.')}finally{setBusy(false)}
  }
  async function copyLink(){
    const link=publicUrl(post.id);
    let copied=false;
    try{copied=!!window.ProtlysNative?.copyText?.(link)}catch{}
    if(!copied&&navigator.clipboard?.writeText){
      try{await navigator.clipboard.writeText(link);copied=true}catch{}
    }
    if(!copied){
      let field;
      try{
        field=document.createElement('textarea');
        field.value=link;field.setAttribute('readonly','');
        field.style.position='fixed';field.style.left='-9999px';field.style.opacity='0';
        document.body.appendChild(field);field.select();
        copied=document.execCommand('copy');
      }catch{}finally{field?.remove()}
    }
    setMessage(copied?'Link copied.':'Could not copy the link. Try sharing the card or selecting the post URL.');
  }
  if(!open||!mounted)return null;
  const previewStyle={width:360*scale,height:cardHeight*scale,position:'relative',flex:'0 0 auto'};
  const themeIsDark=document.documentElement.dataset.theme==='dark';
  return createPortal(<div style={{position:'fixed',inset:0,zIndex:2147483000,fontFamily:'Manrope,sans-serif'}}>
    <div aria-hidden="true" onClick={onClose} style={{position:'absolute',inset:0,background:'rgba(0,0,0,.62)'}}/>
    <section role="dialog" aria-modal="true" aria-label="Share post" style={{position:'absolute',inset:0,height:'100dvh',padding:'max(env(safe-area-inset-top),10px) 16px calc(8px + env(safe-area-inset-bottom))',boxSizing:'border-box',background:themeIsDark?'#121513':'#F7F8F6',color:themeIsDark?'#fff':'#111',display:'flex',flexDirection:'column',overflow:'hidden'}}>
      <div style={{height:52,flex:'0 0 52px',display:'flex',alignItems:'center',justifyContent:'space-between',position:'relative',zIndex:20}}>
        <div style={{fontSize:18,fontWeight:900,lineHeight:1.2}}>Share post</div>
        <button type="button" onClick={onClose} aria-label="Close share sheet" style={{width:44,height:44,minWidth:44,padding:0,border:'1px solid '+(themeIsDark?'#292D29':'#AEB7B0'),borderRadius:'50%',background:themeIsDark?'#151815':'#111',color:'#fff',fontSize:22,fontWeight:800,lineHeight:1,display:'grid',placeItems:'center'}}><span aria-hidden="true" style={{display:'block',lineHeight:1,margin:0}}>×</span></button>
      </div>

      <div style={{flex:'1 1 auto',minHeight:0,display:'flex',alignItems:'center',justifyContent:'center',overflow:'auto',padding:'4px 0 8px',position:'relative',zIndex:1}}>
        <div style={previewStyle}>
          <div ref={cardRef} style={{position:'absolute',left:0,top:0,width:360,transform:`scale(${scale})`,transformOrigin:'top left'}}>
            <PostShareCard post={post} theme={theme} qrDataUrl={assets.qr||''} logoDataUrl={assets[theme]||'/protlys-logo-exact.png'}/>
          </div>
        </div>
      </div>

      <div style={{height:48,flex:'0 0 48px',display:'grid',gridTemplateColumns:'repeat(3,minmax(0,1fr))',gap:8,alignItems:'center',padding:'4px 0',position:'relative',zIndex:20}}>
        {THEMES.map(item=><button key={item} type="button" aria-pressed={theme===item} onClick={()=>setTheme(item)} style={{height:40,minWidth:0,width:'100%',border:'1px solid #D7DDD8',borderRadius:20,background:theme===item?'#151815':'#FFFFFF',color:theme===item?'#FFFFFF':'#111111',fontSize:12,fontWeight:900}}>{LABELS[item]}</button>)}
      </div>

      <div style={{height:116,flex:'0 0 116px',display:'flex',flexDirection:'column',justifyContent:'flex-end',gap:8,position:'relative',zIndex:20,background:themeIsDark?'#121513':'#F7F8F6'}}>
        <button type="button" onClick={share} disabled={busy||!assets.qr} style={{height:56,border:0,borderRadius:28,background:'#2d794f',color:'#FFFFFF',fontSize:14,fontWeight:900,opacity:(busy||!assets.qr)?.6:1}}>{busy?'Creating…':'Share card'}</button>
        <div style={{height:44,display:'grid',gridTemplateColumns:'1fr 1fr',gap:8}}>
          <button type="button" onClick={save} disabled={busy} style={{height:44,border:'1px solid '+(themeIsDark?'#292D29':'#AEB7B0'),borderRadius:22,background:themeIsDark?'#151815':'#fff',color:themeIsDark?'#fff':'#111',fontSize:12,fontWeight:900}}>Save image</button>
          <button type="button" onClick={copyLink} style={{height:44,border:'1px solid '+(themeIsDark?'#292D29':'#AEB7B0'),borderRadius:22,background:themeIsDark?'#151815':'#fff',color:themeIsDark?'#fff':'#111',fontSize:12,fontWeight:900}}>Copy link</button>
        </div>
      </div>
      {message&&<div role="status" style={{position:'absolute',left:16,right:16,bottom:'calc(124px + env(safe-area-inset-bottom))',textAlign:'center',fontSize:11,fontWeight:800,color:'#2d794f',pointerEvents:'none'}}>{message}</div>}
    </section>
  </div>,document.body);
}
