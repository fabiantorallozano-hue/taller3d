import QRCode from 'qrcode';
import type {Bed,Geometry,ModelConfig,Point3} from '../types';
import {meshXML,zipMulti} from './three-mf.js';

export const QR_DEFAULT='https://makerworld.com/en';
export const QR_MARGIN=4;
export const QR_MAX_BYTES=500;
export type QrCorrection='L'|'M'|'Q'|'H';
export function qrMatrix(content:string,level:QrCorrection='M'){
 if(typeof content!=='string'||!content.trim())throw Error('qr-vacio');
 if(new TextEncoder().encode(content).length>QR_MAX_BYTES)throw Error('qr-largo');
 return QRCode.create(content,{errorCorrectionLevel:level}).modules;
}
export function qrSettings(o:ModelConfig){
 const size=Number(o.qrSize??62),base=Number(o.base??1.6),rel=Number(o.rel??.8);
 if(!Number.isFinite(size)||size<40||size>150||!Number.isFinite(base)||base<1||base>6||!Number.isFinite(rel)||rel<.4||rel>3)throw Error('qr-medidas');
 const level=o.qrCorrection??'M';
 if(!['L','M','Q','H'].includes(level))throw Error('qr-medidas');
 const modules=qrMatrix(o.t,level);
 const pitch=size/(modules.size+2*QR_MARGIN);
 return {size,base,rel,modules,pitch,margin:pitch*QR_MARGIN,radius:2};
}
type P2=[number,number];
const round=(v:number)=>Math.round(v*1000)/1000;
function point(p:P2,z:number):Point3{return [round(p[0]),round(p[1]),round(z)]}
function prism(poly:P2[],z0:number,z1:number,exposed:boolean[],out:Point3[]){
 const center:P2=[poly.reduce((n,p)=>n+p[0],0)/poly.length,poly.reduce((n,p)=>n+p[1],0)/poly.length];
 const lo=point(center,z0),hi=point(center,z1);
 for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length],A=point(a,z0),B=point(b,z0),C=point(b,z1),D=point(a,z1);
  out.push(lo,B,A,hi,D,C);
  if(exposed[i])out.push(A,B,C,A,C,D);
 }
}
export function qrGeometry(o:ModelConfig,bed:Bed):Geometry{
 const s=qrSettings(o),{size,base,rel,pitch,margin,radius,modules}=s,half=size/2;
 const plate:Point3[]=[],code:Point3[]=[],outline:P2[]=[];
 // CCW rounded rectangle, no coincident corners or overlapping shells.
 for(let k=0;k<4;k++){
  const cx=k===0||k===3?half-radius:-half+radius,cy=k<2?half-radius:-half+radius;
  for(let i=0;i<=16;i++){const a=(k*Math.PI/2+i*Math.PI/32);outline.push([cx+radius*Math.cos(a),cy+radius*Math.sin(a)])}
 }
 prism(outline,0,base,outline.map(()=>true),plate);
 const n=modules.size,filled=(r:number,c:number)=>r>=0&&c>=0&&r<n&&c<n&&!!modules.get(r,c);
 const delta=Math.min(.025,pitch*.025);
 for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(filled(r,c)){
  const x=-half+margin+c*pitch,y=half-margin-(r+1)*pitch;
  const corners:P2[]=[[x,y],[x+pitch,y],[x+pitch,y+pitch],[x,y+pitch]];
  const neighbors=[filled(r+1,c),filled(r,c+1),filled(r-1,c),filled(r,c-1)];
  const diagonal=[filled(r+1,c-1),filled(r+1,c+1),filled(r-1,c+1),filled(r-1,c-1)];
  const poly:P2[]=[],walls:boolean[]=[];
  // Only separate diagonal-only contacts with a microscopic chamfer, to
  // prevent non-manifold vertical edges. All other square modules stay exact.
  for(let k=0;k<4;k++){
   const prev=(k+3)%4,p=corners[k],a=corners[prev],b=corners[(k+1)%4];
   if(!neighbors[prev]&&!neighbors[k]&&diagonal[k]){
    poly.push([p[0]+(a[0]-p[0])*delta/pitch,p[1]+(a[1]-p[1])*delta/pitch]);walls.push(true);
    poly.push([p[0]+(b[0]-p[0])*delta/pitch,p[1]+(b[1]-p[1])*delta/pitch]);walls.push(!neighbors[k]);
   }else{poly.push(p);walls.push(!neighbors[k])}
  }
  prism(poly,base,base+rel,walls,code);
 }
 const color=(c:string,fallback:string)=>/^#[0-9a-f]{6}$/i.test(c)?c:fallback;
 return {parts:[{n:'Base',c:color(o.cb,'#ffffff'),tris:plate},{n:'Codigo QR',c:color(o.cl,'#000000'),tris:code}],n:1,largos:0,layout:{w:size,h:size,n:1,largos:0,cabe:size<=bed[0]&&size<=bed[1]&&base+rel<=bed[2]}};
}
export function qrExport(o:ModelConfig,bed:Bed){
 const s=qrSettings(o);
 if(s.pitch<.8)throw Error('qr-pequeno');
 const g=qrGeometry(o,bed);if(!g.layout?.cabe)throw Error('no-cabe');
 const objects=g.parts.map((p,i)=>'<object id="'+(i+2)+'" name="'+p.n+'" type="model" pid="1" pindex="'+i+'">'+meshXML(p.tris,1,i)+'</object>').join('');
 const model='<?xml version="1.0" encoding="UTF-8"?><model unit="millimeter" xml:lang="es-ES" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02"><metadata name="Application">Taller 3D</metadata><resources><basematerials id="1">'+g.parts.map(p=>'<base name="'+p.n+'" displaycolor="'+p.c.toUpperCase()+'FF"/>').join('')+'</basematerials>'+objects+'<object id="4" name="Placa QR" type="model"><components><component objectid="2"/><component objectid="3"/></components></object></resources><build><item objectid="4"/></build></model>';
 return zipMulti([{name:'[Content_Types].xml',data:'<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>'},{name:'_rels/.rels',data:'<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>'},{name:'3D/3dmodel.model',data:model}]);
}
export function qrError(e:unknown){switch(e instanceof Error?e.message:''){
 case 'qr-vacio':return 'Introduce un enlace o texto para generar el código QR.';
 case 'qr-largo':return 'El contenido supera el límite de 500 bytes UTF-8.';
 case 'qr-pequeno':return 'Aumenta el tamaño de la placa o reduce el contenido: cada módulo debe medir al menos 0,8 mm.';
 case 'qr-medidas':return 'Revisa las medidas y la corrección de errores.';
 default:return 'No se pudo generar el código QR.';
}}
