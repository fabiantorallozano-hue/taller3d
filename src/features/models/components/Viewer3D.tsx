import {qrError} from '../services/qr';
import {useEffect,useMemo,useRef,useState} from 'react';
import type {PointerEvent as ReactPointerEvent,KeyboardEvent as ReactKeyboardEvent} from 'react';
import type {Dimensions,ModelConfig,ViewerEngine} from '../types';
import type {ModelRuntime} from '../services/model-runtime';
import {createViewerEngine} from '../services/viewer-engine.js';
import {parameterValue} from '../services/catalog';
import {Button} from '../../../shared/components/Button';
type Pos={x:number;y:number};
type Gesture={mode:'rotate'|'pan'|'hold';id:number;x:number;y:number}|{mode:'pinch';last:{x:number;y:number;d:number}};
type Measurements=Dimensions&{n:number;largos:number};
const fmt=(n:number)=>Number(n.toFixed(1)).toLocaleString('es-ES');
function height(model:ModelConfig){if(model.forma==='standmando')return 76.416;if(model.forma==='qrcode')return Number(model.base??1.6)+model.rel;return Number(parameterValue(model,'base')??3)+Math.max(model.forma==='matricula'||model.forma==='vicky'||model.forma==='maria'?.4:.6,model.rel)}
export function Viewer3D({model,runtime}:{model:ModelConfig;runtime:ModelRuntime}){
 const host=useRef<HTMLSpanElement>(null),wrap=useRef<HTMLDivElement>(null);
 const [moveMode,setMoveMode]=useState(false),[fallback,setFallback]=useState(!runtime.webgl),[full,setFull]=useState(false);
 const [loading,setLoading]=useState(true),[error,setError]=useState(''),[measure,setMeasure]=useState<Measurements|null>(null);
 const engine:ViewerEngine=useMemo(()=>fallback?createViewerEngine(runtime.bed,runtime.geometry,false):runtime.viewer,[runtime,fallback]);
 const pointers=useRef(new Map<number,Pos>()),gesture=useRef<Gesture|null>(null);
 function resetGesture(){pointers.current.clear();gesture.current=null;if(host.current)host.current.style.cursor=moveMode?'move':'grab'}
 function resetView(rx=42,rz=-18){resetGesture();if(host.current)try{engine.reset(host.current,rx,rz)}catch{setFallback(true)}}
 useEffect(()=>{
  const el=host.current;if(!el)return;
  try{engine.reset(el)}catch{engine.dispose(el);setFallback(true)}
  const ro=new ResizeObserver(()=>{if(el.isConnected&&el.clientWidth)try{engine.draw(el)}catch{setFallback(true)}});
  ro.observe(el);
  const wheel=(e:WheelEvent)=>{e.preventDefault();engine.zoom(el,Math.exp(-Math.max(-180,Math.min(180,e.deltaY*(e.deltaMode===1?16:1)))*.0018))};
  const clear=()=>{pointers.current.clear();gesture.current=null;el.style.cursor='grab'};
  const fullscreen=()=>{setFull(document.fullscreenElement===wrap.current);clear();engine.draw(el)};
  el.addEventListener('wheel',wheel,{passive:false});window.addEventListener('blur',clear);document.addEventListener('fullscreenchange',fullscreen);
  return()=>{ro.disconnect();el.removeEventListener('wheel',wheel);window.removeEventListener('blur',clear);document.removeEventListener('fullscreenchange',fullscreen);clear();engine.dispose(el)};
 },[engine]);
 useEffect(()=>{
  let active=true;setLoading(true);setError('');
  const timer=setTimeout(async()=>{
   const el=host.current;if(!el)return;
   try{
    if(fallback){
     const stage=document.createElement('span');
     const d=await runtime.geometry.fallback(stage,model,true);
     if(!active)return;
     // Keep the current camera while replacing the fallback geometry only.
     el.replaceChildren(...Array.from(stage.childNodes));Object.assign(el,{_fit:(stage as unknown as {_fit:unknown})._fit});runtime.geometry.adjustFallback(el);
     const alto=height(model);setMeasure({...d,alto,cabe:d.cabe&&alto<=runtime.bed[2]});
    }else{
     const g=await runtime.geometry.preview(model);if(!active)return;
     const m=engine.show(el,g.parts);setMeasure({...m,n:g.n,largos:g.largos});
    }
   }catch(e){if(!active)return;if(model.forma==='standmando'&&e instanceof Error&&e.message==='stand-reference'){setMeasure(null);setError('No se pudo cargar el soporte. Recarga la página para volver a intentarlo.');return}if(model.forma==='qrcode'&&e instanceof Error&&e.message.startsWith('qr-')){setMeasure(null);setError(qrError(e));if(fallback)el.replaceChildren();else engine.show(el,[]);return}if(!fallback){setFallback(true);return}setError(model.forma==='standmando'?'No se pudo cargar el soporte. Recarga la página para volver a intentarlo.':'No se pudo generar la vista de este modelo.');console.error(e)}
   finally{if(active)setLoading(false)}
  },150);
  return()=>{active=false;clearTimeout(timer)};
 },[model,runtime,engine,fallback]);
 function pair(){const [a,b]=Array.from(pointers.current.values());return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}}
 function down(e:ReactPointerEvent<HTMLSpanElement>){
  if(e.button>2||pointers.current.has(e.pointerId)||(e.pointerType!=='touch'&&pointers.current.size))return;
  e.preventDefault();const el=e.currentTarget;el.focus({preventScroll:true});pointers.current.set(e.pointerId,{x:e.clientX,y:e.clientY});try{el.setPointerCapture(e.pointerId)}catch{}
  gesture.current=pointers.current.size>=2?{mode:'pinch',last:pair()}:{mode:moveMode||e.button===1||e.button===2||e.shiftKey?'pan':'rotate',id:e.pointerId,x:e.clientX,y:e.clientY};
  el.style.cursor=gesture.current.mode==='rotate'?'grabbing':'move';
 }
 function move(e:ReactPointerEvent<HTMLSpanElement>){
  const g=gesture.current,el=e.currentTarget;if(!g||!pointers.current.has(e.pointerId))return;
  if(e.pointerType!=='touch'&&e.buttons===0){resetGesture();return}
  pointers.current.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(g.mode==='pinch'){if(pointers.current.size<2)return;const next=pair();engine.zoom(el,next.d/g.last.d);engine.pan(el,next.x-g.last.x,next.y-g.last.y);g.last=next;return}
  if(g.id!==e.pointerId||g.mode==='hold')return;
  const dx=e.clientX-g.x,dy=e.clientY-g.y;g.x=e.clientX;g.y=e.clientY;
  if(g.mode==='pan')engine.pan(el,dx,dy);else engine.rotate(el,dx,dy);
 }
 function end(e:ReactPointerEvent<HTMLSpanElement>){
  if(!pointers.current.delete(e.pointerId))return;
  if(pointers.current.size>=2)gesture.current={mode:'pinch',last:pair()};
  else if(pointers.current.size===1){const [id,p]=Array.from(pointers.current.entries())[0];gesture.current={mode:'hold',id,...p}}
  else gesture.current=null;
  e.currentTarget.style.cursor=moveMode?'move':'grab';
 }
 function key(e:ReactKeyboardEvent<HTMLSpanElement>){
  const el=e.currentTarget;
  const dirs:Record<string,[number,number]>={ArrowLeft:[-16,0],ArrowRight:[16,0],ArrowUp:[0,-16],ArrowDown:[0,16]};
  if(dirs[e.key]){const [dx,dy]=dirs[e.key];if(moveMode||e.shiftKey)engine.pan(el,dx,dy);else engine.rotate(el,dx*.83,dy*.94)}
  else if(e.key==='+'||e.key==='=')engine.zoom(el,1.12);else if(e.key==='-')engine.zoom(el,1/1.12);
  else if(e.key==='0'||e.key.toLowerCase()==='z')resetView();else if(e.key==='1')resetView(0,0);else if(e.key==='2')resetView(90,0);else if(e.key==='3')resetView(150,-32);else return;e.preventDefault();
 }
 async function toggleFull(){try{if(document.fullscreenElement)await document.exitFullscreen();else await wrap.current?.requestFullscreen()}catch{}}
 const m=measure;
 return <><div className="vwrap" id="viewer-wrap" ref={wrap}>
  <span className="view" id="d-view" tabIndex={0} role="img" aria-label="Modelo 3D interactivo. Arrastra para girar." ref={host} onPointerDown={down} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end} onContextMenu={e=>e.preventDefault()} onDragStart={e=>e.preventDefault()} onKeyDown={key}/>
  <div className="vtoolbar" aria-label="Vistas del modelo"><Button id="d-iso" title="Vista isométrica" onClick={()=>resetView()}>3D</Button><Button id="d-top" title="Vista superior" onClick={()=>resetView(0,0)}>Superior</Button><Button id="d-side" title="Vista lateral" onClick={()=>resetView(90,0)}>Lateral</Button><Button id="d-pan" aria-pressed={moveMode} title="Desplazar sin girar" onClick={()=>{resetGesture();setMoveMode(!moveMode);if(host.current)host.current.style.cursor=!moveMode?'move':'grab'}}>Mover</Button>
  {document.fullscreenEnabled&&<Button id="d-full" title={full?'Salir de pantalla completa':'Pantalla completa'} aria-label={full?'Salir de pantalla completa':'Pantalla completa'} onClick={()=>void toggleFull()}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M8 3H3v5m13-5h5v5M3 16v5h5m8 0h5v-5"/></svg></Button>}</div>
  {loading&&<span className="vloading" id="v-loading" role="status">Calculando modelo...</span>}
  {m&&<span className="vmeasure" id="v-measure" aria-live="polite">{fmt(m.w)} × {fmt(m.h)} × {fmt(m.alto)} mm</span>}
  <Button id="d-cen" className="vcen" onClick={()=>resetView()}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="6"/><path d="M12 2v4m0 12v4M2 12h4m12 0h4"/></svg>Centrar</Button><span className="vhint">Izq.: girar · Der. o Mover: desplazar · Rueda: zoom</span>
 </div><p className="note" id="d-info" role="status">{error||(m?`${m.n} ${m.n===1?'pieza':'piezas'} en la cama. Ocupan unos ${Math.round(m.w)} × ${Math.round(m.h)} mm y ${fmt(m.alto)} mm de alto. ${m.cabe?'Caben':'No caben'} en la cama de ${runtime.bed.join(' × ')} mm.${m.largos?' Aviso: hay nombres demasiado largos. Acórtalos.':''}`:'')}</p><p className="note">Teclado: flechas giran, + / - zoom, 0 isométrica, 1 desde arriba, 2 lateral, 3 desde abajo, Z centrar.</p></>;
}