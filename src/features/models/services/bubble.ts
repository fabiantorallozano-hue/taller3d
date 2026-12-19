import type {Point3} from '../types';

type Sample={top:Point3;bottom:Point3;boundary:boolean};
type Mask={alpha:Uint8Array;width:number;height:number;samples:number};
const THRESHOLD=127.5;
/** Chamfer distance to the outside of the glyph, including its counters. */
function distances(alpha:Uint8Array,w:number,h:number){
 const d=new Float32Array(alpha.length);
 for(let i=0;i<d.length;i++)d[i]=alpha[i]>THRESHOLD?1e6:0;
 const diag=Math.SQRT2;
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;d[i]=Math.min(d[i],d[i-1]+1,d[i-w]+1,d[i-w-1]+diag,d[i-w+1]+diag)}
 for(let y=h-2;y>=1;y--)for(let x=w-2;x>=1;x--){const i=y*w+x;d[i]=Math.min(d[i],d[i+1]+1,d[i+w]+1,d[i+w+1]+diag,d[i+w-1]+diag)}
 // Diffuse the height field inside each glyph. Subpixel boundary conditions
 // keep narrow strokes and counters from acquiring a jagged raised rim.
 const next=new Float32Array(d.length);
 const target=d.slice();
 for(let i=0;i<d.length;i++)if(d[i])d[i]=target[i]=Math.max(.02,d[i]-.5);
 const weight=.018;
 for(let pass=0;pass<48;pass++){
  const src=pass%2?next:d,dst=pass%2?d:next;
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
   const i=y*w+x;if(!target[i])continue;
   let sum=weight*target[i],den=weight;
   for(let j=0;j<4;j++){
    const k=i+(j===0?-1:j===1?1:j===2?-w:w);
    if(target[k]){sum+=src[k];den++}
    else den+=1/Math.max(.04,(alpha[i]-THRESHOLD)/(alpha[i]-alpha[k]));
   }
   dst[i]=sum/den;
  }
 }
 return d;
}
function relief(distance:number,samples:number,height:number){
 const edge=Math.min(.18,height*.35),r=Math.max(.65,height*.72);
 const u=Math.min(1,Math.max(0,distance)/(samples*r));
 return edge+(height-edge)*Math.sin(u*Math.PI/2);
}
function pad(mask:Mask){
 const w=mask.width+2,h=mask.height+2,alpha=new Uint8Array(w*h);
 for(let y=0;y<mask.height;y++)alpha.set(mask.alpha.subarray(y*mask.width,(y+1)*mask.width),(y+1)*w+1);
 return {alpha,w,h,d:distances(alpha,w,h)};
}
/** Per-pixel relief heights for the CSS-only layered fallback. */
export function bubbleHeights(mask:Mask,height:number){
 const {alpha,w,d}=pad(mask),out=new Float32Array(mask.alpha.length);
 for(let y=0;y<mask.height;y++)for(let x=0;x<mask.width;x++){
  const i=(y+1)*w+x+1;if(alpha[i]>THRESHOLD)out[y*mask.width+x]=relief(d[i],mask.samples,height);
 }
 return out;
}
/** Watertight contour-clipped heightfield. Every shared grid-edge intersection
 * is reused by both neighboring triangles; bottom, top and boundary walls
 * therefore have matching edges, including through-holes and islands. */
export function bubbleTriangles(mask:Mask,origin:Point3,height:number):Point3[]{
 const {alpha,w,h,d}=pad(mask),S=mask.samples;
 const out:Point3[]=[],nodes=new Map<number,Sample>(),edges=new Map<number,Map<number,Sample>>();
 const snap=(x:number)=>Math.round(x*1000)/1000;
 const sample=(x:number,y:number,z:number,boundary:boolean):Sample=>{
  const X=snap(origin[0]+(x-.5)/S),Y=snap(origin[1]-(y-.5)/S),B=snap(origin[2]);
  return {top:[X,Y,snap(B+z)],bottom:[X,Y,B],boundary};
 };
 function node(i:number){
  let n=nodes.get(i);if(!n){n=sample(i%w,Math.floor(i/w),relief(d[i],S,height),false);nodes.set(i,n)}return n;
 }
 function edge(a:number,b:number){
  const u=Math.min(a,b),v=Math.max(a,b);let row=edges.get(u);if(!row){row=new Map();edges.set(u,row)}
  let n=row.get(v);if(!n){
   const f=Math.max(.04,Math.min(.96,(THRESHOLD-alpha[u])/(alpha[v]-alpha[u])));
   const x=u%w+(v%w-u%w)*f,y=Math.floor(u/w)+(Math.floor(v/w)-Math.floor(u/w))*f;
   n=sample(x,y,Math.min(.18,height*.35),true);row.set(v,n);
  }return n;
 }
 function clip(ids:number[]){
  const p:Sample[]=[];
  for(let i=0;i<3;i++){const a=ids[(i+2)%3],b=ids[i],inside=alpha[b]>THRESHOLD;
   if(inside!==(alpha[a]>THRESHOLD))p.push(edge(a,b));
   if(inside)p.push(node(b));
  }
  if(p.length<3)return;
  for(let i=1;i<p.length-1;i++){
   const a=p[0],b=p[i],c=p[i+1];out.push(a.bottom,b.bottom,c.bottom,a.top,c.top,b.top);
  }
  for(let i=0;i<p.length;i++){
   const a=p[i],b=p[(i+1)%p.length];
   if(a.boundary&&b.boundary)out.push([...a.bottom],[...a.top],[...b.top],[...a.bottom],[...b.top],[...b.bottom]);
  }
 }
 for(let y=0;y<h-1;y++)for(let x=0;x<w-1;x++){
  const a=y*w+x,b=a+1,c=a+w+1,e=a+w;
  if(alpha[a]>THRESHOLD||alpha[b]>THRESHOLD||alpha[c]>THRESHOLD)clip([a,b,c]);
  if(alpha[a]>THRESHOLD||alpha[c]>THRESHOLD||alpha[e]>THRESHOLD)clip([a,c,e]);
 }
 return out;
}
/** Share vertices across the curved surface so Three.js averages normals
 * instead of showing the individual triangles as flat facets. */
export function indexedBubble(tris:Point3[]){
 const vertices:number[]=[],indices=new Uint32Array(tris.length),seen=new Map<Point3,number>();
 tris.forEach((v,i)=>{let id=seen.get(v);if(id===undefined){id=vertices.length/3;seen.set(v,id);vertices.push(...v)}indices[i]=id});
 return {positions:new Float32Array(vertices),indices};
}
