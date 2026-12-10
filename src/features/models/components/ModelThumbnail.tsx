import {useEffect,useRef,useState} from 'react';import type {ModelRuntime} from '../services/model-runtime';import type {ModelId} from '../types';import {createModel} from '../services/catalog';
export function ModelThumbnail({id,runtime}:{id:ModelId;runtime:ModelRuntime}){
 const host=useRef<HTMLSpanElement>(null),[url,setUrl]=useState(''),[fallback,setFallback]=useState(false);
 useEffect(()=>{let active=true;setUrl('');setFallback(!runtime.webgl);if(runtime.webgl)runtime.thumbnail(id).then(v=>{if(active)setUrl(v)},()=>{if(active)setFallback(true)});return ()=>{active=false}},[id,runtime]);
 useEffect(()=>{if(!fallback||!host.current)return;const el=host.current;let active=true;
  const temp=document.createElement('span');temp.style.width=el.clientWidth+'px';temp.style.height=el.clientHeight+'px';
  Object.assign(temp,{_v:{rx:52,rz:-32,z:1}});
  runtime.geometry.fallback(temp,createModel(id),false).then(()=>{if(!active)return;el.replaceChildren(...Array.from(temp.childNodes));Object.assign(el,{_v:{rx:52,rz:-32,z:1},_fit:(temp as unknown as {_fit:unknown})._fit});runtime.geometry.adjustFallback(el)}).catch(()=>{if(active&&id==='standmando'){el.textContent='Vista previa no disponible';el.style.display='grid';el.style.placeItems='center';}});
  const observer=new ResizeObserver(()=>runtime.geometry.adjustFallback(el));observer.observe(el);
  return()=>{active=false;observer.disconnect();el.replaceChildren()};
 },[fallback,id,runtime]);
 return <span className="view">{url?<img className="model-thumbnail-image" src={url} alt=""/>:<span className="thumbnail-fallback" ref={host}/>}</span>;
}