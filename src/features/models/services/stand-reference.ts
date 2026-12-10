import type {Point3} from '../types';
import type {StandReference} from './stand';

const KEY='t3d-stand-reference-v1';
const EXPECTED_SHA='4100ba6036e496e0672ea99f7576bd156bf11a434365e0fa47354057ddef1ed5';
const CORE='http://schemas.microsoft.com/3dmanufacturing/core/2015/02';
export function readStandReference():StandReference|undefined{
 try{const raw=localStorage.getItem(KEY);return raw?JSON.parse(raw) as StandReference:undefined}catch{return undefined}
}
// Only the exact original file is accepted: the mounting geometry depends on it.
export async function importStandReference(file:File):Promise<StandReference>{
 if(file.size>5*1024*1024)throw Error('stand-file');
 const data=await file.arrayBuffer();
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),b=>b.toString(16).padStart(2,'0')).join('');
 if(digest!==EXPECTED_SHA)throw Error('stand-file');
 const view=new DataView(data),bytes=new Uint8Array(data),decoder=new TextDecoder();
 let end=data.byteLength-22;
 while(end>=0&&view.getUint32(end,true)!==0x06054b50)end--;
 if(end<0)throw Error('stand-file');
 let offset=view.getUint32(end+16,true);
 const wanted=new Map<string,Uint8Array>();
 for(let i=0;i<view.getUint16(end+10,true);i++){
  if(view.getUint32(offset,true)!==0x02014b50)throw Error('stand-file');
  const nameLength=view.getUint16(offset+28,true),extra=view.getUint16(offset+30,true),comment=view.getUint16(offset+32,true);
  const name=decoder.decode(bytes.subarray(offset+46,offset+46+nameLength));
  if(name==='3D/Objects/object_2.model'||name==='3D/Objects/object_3.model'){
   const method=view.getUint16(offset+10,true),size=view.getUint32(offset+20,true),local=view.getUint32(offset+42,true);
   const start=local+30+view.getUint16(local+26,true)+view.getUint16(local+28,true);
   const compressed=bytes.slice(start,start+size);
   if(method===0)wanted.set(name,compressed);
   else if(method===8){const stream=new Blob([compressed]).stream().pipeThrough(new DecompressionStream('deflate-raw'));wanted.set(name,new Uint8Array(await new Response(stream).arrayBuffer()))}
   else throw Error('stand-file');
  }
  offset+=46+nameLength+extra+comment;
 }
 function mesh(name:string){
  const data=wanted.get(name);if(!data)throw Error('stand-file');
  const xml=new DOMParser().parseFromString(decoder.decode(data),'application/xml');
  if(xml.querySelector('parsererror'))throw Error('stand-file');
  const vertices=Array.from(xml.getElementsByTagNameNS(CORE,'vertex'),v=>['x','y','z'].map(k=>Number(v.getAttribute(k))) as Point3);
  const triangles=Array.from(xml.getElementsByTagNameNS(CORE,'triangle'),t=>['v1','v2','v3'].map(k=>Number(t.getAttribute(k))) as [number,number,number]);
  if(!vertices.length||!triangles.length||vertices.some(v=>!v.every(Number.isFinite))||triangles.some(t=>!t.every(i=>Number.isInteger(i)&&i>=0&&i<vertices.length)))throw Error('stand-file');
  return {vertices,triangles};
 }
 const result={stand:mesh('3D/Objects/object_2.model'),spider:mesh('3D/Objects/object_3.model')};
 try{localStorage.setItem(KEY,JSON.stringify(result))}catch{/* still usable in the current session */}
 return result;
}
