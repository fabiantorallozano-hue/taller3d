import {readStandReference,importStandReference} from './stand-reference';
import {triangulate} from './stand-triangulate.js';
import type {Bed,Geometry,ModelConfig,Point3,MeshPart} from '../types';
import {FIGURES,standFigure,figureColor,figurePalette,type FigureRegion,type FigureShape} from './stand-figures';
import {meshXML,zipMulti} from './three-mf.js';

type P=[number,number];
type Indexed={vertices:Point3[];triangles:[number,number,number][]};
export type StandReference={stand:Indexed;spider:Indexed};
let cached:Promise<StandReference>|undefined;
export function loadStand(){return cached??=(Promise.resolve().then(async()=>{const saved=readStandReference();if(saved)return saved;if(!import.meta.env.DEV)throw Error('stand-reference');const r=await fetch(import.meta.env.BASE_URL+'stand-reference.local.json');if(!r.ok)throw Error('stand-reference');return r.json() as Promise<StandReference>}).catch(()=>{cached=undefined;throw Error('stand-reference')}))}
export async function uploadStand(file:File){const source=await importStandReference(file);cached=Promise.resolve(source);return source}
const area=(p:P[])=>p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a[0]*b[1]-a[1]*b[0]},0)/2;
const orient=(p:P[],ccw:boolean)=>((area(p)>0)===ccw?p.slice():p.slice().reverse());
const at=(p:P,z:number):Point3=>[p[0],p[1],z];
const peg:P[]=[[-2.03079224,1.14483356],[0.000274658203,-2.37306118],[2.03134155,1.14483356]];
function surface(out:Point3[],outer:P[],holes:P[][],z:number,up:boolean){
 const all=[...outer,...holes.flat()];
 for(const [a,b,c] of triangulate(outer,holes)){
  const p=all[a],q=all[b],r=all[c],cross=(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);
  if(Math.abs(cross)<1e-8)continue;
  out.push(at(p,z),at((cross>0)===up?q:r,z),at((cross>0)===up?r:q,z));
 }
}
function wall(out:Point3[],p:P[],bottom:number,top:number){p.forEach((a,i)=>{const b=p[(i+1)%p.length];out.push(at(a,bottom),at(b,bottom),at(b,top),at(a,bottom),at(b,top),at(a,top))})}
/** One continuous closed shell: front silhouette with the original triangular peg. */
export function figureTriangles(shape:FigureShape,relief=2,scale=1):Point3[]{
 const outline=orient(shape.outline.map(([x,y])=>[x*scale,y*scale]),true),holes=(shape.holes??[]).map(h=>orient(h.map(([x,y])=>[x*scale,y*scale]),false));
 const pin=orient(peg,true),out:Point3[]=[];
 surface(out,outline,holes,.5+relief,true);
 surface(out,outline,[...holes,orient(pin,false)],.5,false);
 wall(out,outline,.5,.5+relief);holes.forEach(h=>wall(out,h,.5,.5+relief));
 wall(out,pin,-2.5,.5);surface(out,pin,[],-2.5,false);
 return out;
}
/** Flush multicolor face: all inserts are full closed solids, and their recesses
 * are cut out of the parent. Shared boundaries touch; volumes never overlap. */
export function coloredFigure(o:ModelConfig):MeshPart[]{
 const id=standFigure(o.figure),scale=Math.max(.9,Math.min(1.05,Number(o.figureScale??100)/100)),rel=Math.max(1.6,Math.min(3,Number(o.rel??2)));
 const top=.5+rel,seat=top-Math.min(.8,rel/2),parts=new Map<string,MeshPart>();
 const contour=(r:FigureRegion,ccw:boolean)=>orient(r.outline.map(([x,y])=>[x*scale,y*scale]),ccw);
 const root=FIGURES[id].front;
 const pin=orient(peg,true);
 function walk(r:FigureRegion,isRoot:boolean){
  const outer=contour(r,true),children=r.children??[],holes=children.map(c=>contour(c,false)),tris:Point3[]=[];
  surface(tris,outer,holes,top,true);
  if(isRoot){
   surface(tris,outer,[orient(pin,false)],.5,false);
   wall(tris,outer,.5,top);
   for(const h of holes){wall(tris,h,seat,top);surface(tris,orient(h,true),[],seat,true)}
   wall(tris,pin,-2.5,.5);surface(tris,pin,[],-2.5,false);
  }else{
   surface(tris,outer,holes,seat,false);wall(tris,outer,seat,top);holes.forEach(h=>wall(tris,h,seat,top));
  }
  let part=parts.get(r.key);if(!part){part={n:FIGURES[id].label+' - '+(figurePalette(id).find(p=>p.key===r.key)?.label??r.label),c:figureColor(id,r.key,o.figureColors,o.cl),tris:[]};parts.set(r.key,part)}
  part.tris.push(...tris);children.forEach(c=>walk(c,false));
 }
 walk(root,true);return [...parts.values()];
}
export function spiderPreviewPath(source:StandReference){
 return source.spider.triangles.map(t=>t.map(i=>source.spider.vertices[i])).filter(([a,b,c])=>Math.min(a[2],b[2],c[2])>=.49&&((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))>1e-8).map(t=>t.map(([x,y],i)=>(i?'L':'M')+x.toFixed(3)+' '+(-y).toFixed(3)).join(' ')+'Z').join(' ');
}
const expand=(m:Indexed)=>m.triangles.flatMap(t=>t.map(i=>m.vertices[i].slice() as Point3));
const bounds=(v:Point3[])=>{const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(const p of v)for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],p[k]);hi[k]=Math.max(hi[k],p[k])}return {lo,hi,w:hi[0]-lo[0],h:hi[1]-lo[1],z:hi[2]-lo[2]}};
function position(v:Point3[],cx:number,cy:number){const b=bounds(v);return v.map(p=>[p[0]-(b.lo[0]+b.hi[0])/2+cx,p[1]-(b.lo[1]+b.hi[1])/2+cy,p[2]-b.lo[2]] as Point3)}
const color=(s:string,fallback:string)=>/^#[0-9a-f]{6}$/i.test(s)?s:fallback;
export function standGeometry(o:ModelConfig,bed:Bed,source:StandReference,frontUp=false):Geometry{
 const id=standFigure(o.figure);
 // Reproduce the reference's printing rotation, without its two-plate offsets.
 const stand=expand(source.stand).map(([x,y,z])=>[x+2.7483557e-6*y+2.1797182e-6*z,2.7483557e-6*x-.227742524*y-.973721389*z,-2.1797182e-6*x+.973721389*y-.227742524*z] as Point3);
 const raw:MeshPart[]=id==='spiderman'?[{n:FIGURES[id].label,c:figureColor(id,'body',o.figureColors,o.cl),tris:expand(source.spider)}]:coloredFigure(o);
 const rotate=([x,y,z]:Point3):Point3=>frontUp?[x,y,z]:[x,-y,-z];
 const figure=raw.map(p=>({...p,tris:p.tris.map(rotate)}));
 const a=bounds(stand),b=bounds(figure.flatMap(p=>p.tris)),gap=8,w=a.w+b.w+gap,h=Math.max(a.h,b.h),alto=Math.max(a.z,b.z);
 const shift=([x,y,z]:Point3):Point3=>[x-(b.lo[0]+b.hi[0])/2+w/2-b.w/2,y-(b.lo[1]+b.hi[1])/2,z-b.lo[2]];
 const parts:MeshPart[]=[{n:'Soporte',c:color(o.cb,'#25272c'),tris:position(stand,-w/2+a.w/2,0)},...figure.map(p=>({...p,tris:p.tris.map(shift)}))];
 return {parts,n:2,largos:0,layout:{w,h,n:2,largos:0,cabe:w<=bed[0]&&h<=bed[1]&&alto<=bed[2]}};
}
const esc=(s:string)=>s.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
export function standExport(o:ModelConfig,bed:Bed,source:StandReference){
 const g=standGeometry(o,bed,source);if(!g.layout?.cabe)throw Error('no-cabe');
 const model='<?xml version="1.0" encoding="UTF-8"?><model unit="millimeter" xml:lang="es-ES" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02"><metadata name="Application">Taller 3D</metadata><resources><basematerials id="1">'+g.parts.map(p=>'<base name="'+esc(p.n)+'" displaycolor="'+p.c.toUpperCase()+'FF"/>').join('')+'</basematerials>'+g.parts.map((p,i)=>'<object id="'+(i+2)+'" type="model" name="'+esc(p.n)+'" pid="1" pindex="'+i+'">'+meshXML(p.tris,1,i)+'</object>').join('')+'<object id="'+(g.parts.length+2)+'" name="Soporte mando" type="model"><components>'+g.parts.map((_,i)=>'<component objectid="'+(i+2)+'"/>').join('')+'</components></object></resources><build><item objectid="'+(g.parts.length+2)+'"/></build></model>';
 return zipMulti([{name:'[Content_Types].xml',data:'<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>'},{name:'_rels/.rels',data:'<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>'},{name:'3D/3dmodel.model',data:model}]);
}
/** Top projection for computers without WebGL, uses the actual triangle geometry. */
export function standFallback(host:HTMLElement,g:Geometry,bed:Bed){
 const stage=document.createElement('div');stage.className='stage';stage.style.width=bed[0]+'px';stage.style.height=bed[1]+'px';
 const canvas=document.createElement('canvas');canvas.width=Math.ceil(bed[0]*3);canvas.height=Math.ceil(bed[1]*3);canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;background:#272c35;border:1px solid #536071';
 const ctx=canvas.getContext('2d');if(ctx){ctx.scale(3,3);ctx.translate(bed[0]/2,bed[1]/2);for(const p of g.parts){ctx.fillStyle=p.c;for(let i=0;i<p.tris.length;i+=3){ctx.beginPath();p.tris.slice(i,i+3).forEach(([x,y],j)=>j?ctx.lineTo(x,-y):ctx.moveTo(x,-y));ctx.closePath();ctx.fill()}}}
 stage.append(canvas);host.replaceChildren(stage);return g.layout!;
}
