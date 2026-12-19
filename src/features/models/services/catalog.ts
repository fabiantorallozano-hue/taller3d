import {FIGURES,standFigure} from './stand-figures';
import {ALL,KT,DEF,TAGS,PARAMS,IMPS,DOWNLOAD_TITLES} from './registry.js';import type {ModelConfig,ModelId,ParamKey,Bed} from '../types';import {load,save} from '../../../shared/services/storage';
export function isModelId(value:unknown):value is ModelId{return typeof value==='string'&&ALL.includes(value as ModelId)}
export function createModel(id:ModelId,patch:Partial<ModelConfig>={}):ModelConfig{
 const m={gr:0,rel:2,t:'Nombre',font:'Pacifico',cl:'#ffffff',cb:'#0e7c86',...DEF[id],...patch,id,forma:id,tipo:KT.includes(id)?id:undefined};
 for(const p of PARAMS[id]??[]){
  const value=m[p.k];if(value===undefined||typeof value!==typeof p.d)Object.assign(m,{[p.k]:p.d});
 }
 if(id==='maria'){m.versionMaria=3;if(m.font==='Original 3MF')m.font='Bagel Fat One';}
 if(id==='standmando'){m.figure=standFigure(m.figure);m.t=FIGURES[m.figure].label;if(m.figureColors&&typeof m.figureColors==='object')m.figureColors=Object.fromEntries(Object.entries(m.figureColors).filter(([key])=>Object.prototype.hasOwnProperty.call(FIGURES,key)));}
 if(id==='qrcode'){
  if(typeof m.t!=='string')m.t=DEF.qrcode.t!;
  if(!['L','M','Q','H'].includes(m.qrCorrection??''))m.qrCorrection='M';
 }
 return m;
}
export function loadModels(){
 const saved=load<unknown>('t3d-modelos3',[]),old=load<unknown>('t3d-adorno',null);
 return ALL.map(id=>{let entry=Array.isArray(saved)?saved.find(x=>x&&x.forma===id):null;if(!entry&&id==='disco'&&old&&typeof old==='object'&&!Array.isArray(old))entry=old;if(id==='matricula'&&entry?.versionMatricula!==2)entry=null;if(id==='maria'){if(entry?.versionMaria===2){if(entry.t==='María')entry={...entry,t:'Vicky'}}else if(entry?.versionMaria!==3)entry=null;}return createModel(id,entry??{})});
}
export function persistModels(models:ModelConfig[]){return save('t3d-modelos3',models)}
export function recommendations(id:ModelId){return ALL.filter(f=>f!==id).map(f=>({id:f,common:TAGS[f].filter(t=>TAGS[id].includes(t))})).sort((a,b)=>b.common.length-a.common.length).slice(0,5)}
export function lines(o:ModelConfig){const list=String(o.t).split(/\r?\n/).map(x=>x.trim()).filter(Boolean);return (list.length?list:['Nombre']).slice(0,40)}
export function loadPrinter(){try{const n=Number(localStorage.getItem('t3d-impresora'));return Number.isInteger(n)&&n>=0&&n<IMPS.length?n:0}catch{return 0}}
export function savePrinter(i:number){try{localStorage.setItem('t3d-impresora',String(i))}catch{}}
export function printerBed(i:number):Bed{const p=IMPS[i]??IMPS[0];return [p[1],p[2],p[3]]}
export function sourceFont(o:ModelConfig){return o.font==='Original 3MF'?(o.forma==='maria'?'Bagel Fat One':o.forma==='vicky'?'Pacifico':'Rubik'):o.font}
function fileSlug(value:string){return value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/gi,'-').replace(/^-|-$/g,'').toLowerCase()}
export function fileName(o:ModelConfig){
 const title=fileSlug(DOWNLOAD_TITLES[o.forma]);
 // QR content can be a private URL or text, not a list of names.
 if(o.forma==='qrcode')return title+'.3mf';
 if(o.forma==='standmando')return title+'-'+fileSlug(FIGURES[standFigure(o.figure)].label)+'.3mf';
 const names=lines(o),first=fileSlug(names[0]).slice(0,120).replace(/-$/,'')||'nombre';
 const suffix=names.length>1?'-y-'+(names.length-1)+'-mas':'';
 return title+'-'+first+suffix+'.3mf';
}
export function parameterValue(o:ModelConfig,k:ParamKey){return o[k]??PARAMS[o.forma]?.find(p=>p.k===k)?.d}
