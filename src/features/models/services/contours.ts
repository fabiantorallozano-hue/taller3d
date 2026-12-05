import type {Point2} from './mesh-quality';
import {simplifyClosedContour} from './mesh-quality';

export function contourArea(points:Point2[]):number{
 let area=0;for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length];area+=a[0]*b[1]-b[0]*a[1]}return area/2;
}
/** Marching squares on alpha samples at pixel centres, interpolating the
 * 50% coverage crossing. Padded samples close contours at canvas edges.
 * Edges are oriented with the filled region on the right in canvas space. */
export function traceAlphaContours(alpha:Uint8Array,w:number,h:number,blur=true):Point2[][]{
 if(alpha.length!==w*h)throw Error('invalid mask');
 const field=new Uint8Array(alpha.length);
 if(blur){
  const temp=new Float32Array(alpha.length);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const k=y*w+x;temp[k]=((x?alpha[k-1]:0)+2*alpha[k]+(x+1<w?alpha[k+1]:0))/4;
  }
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const k=y*w+x;field[k]=Math.round(((y?temp[k-w]:0)+2*temp[k]+(y+1<h?temp[k+w]:0))/4);
  }
 }else field.set(alpha);
 const value=(x:number,y:number)=>x>=0&&y>=0&&x<w&&y<h?field[y*w+x]:0;
 const edges=new Map<number,number>(),coords=new Map<number,Point2>();
 const stride=w+2;
 for(let y=-1;y<h;y++)for(let x=-1;x<w;x++){
  const a=value(x,y),b=value(x+1,y),c=value(x+1,y+1),d=value(x,y+1);
  const code=(a>=128?1:0)|(b>=128?2:0)|(c>=128?4:0)|(d>=128?8:0);
  if(!code||code===15)continue;
  const k=2*((y+1)*stride+x+1);
  const keys=[k,k+3,k+2*stride,k+1]; // top,right,bottom,left
  function at(i:number){
   const key=keys[i];if(coords.has(key))return key;
   const f=(v:number,u:number)=>Math.max(0,Math.min(1,(127.5-v)/(u-v)));
   const p:Point2=i===0?[x+.5+f(a,b),y+.5]:i===1?[x+1.5,y+.5+f(b,c)]:i===2?[x+.5+f(d,c),y+1.5]:[x+.5,y+.5+f(a,d)];
   coords.set(key,p);return key;
  }
  function link(i:number,j:number){const u=at(i),v=at(j);if(edges.has(u))throw Error('ambiguous contour');edges.set(u,v)}
  switch(code){
   case 1:link(0,3);break;case 2:link(1,0);break;case 3:link(1,3);break;case 4:link(2,1);break;
   case 5:if(a+b+c+d>=510){link(0,1);link(2,3)}else{link(0,3);link(2,1)}break;
   case 6:link(2,0);break;case 7:link(2,3);break;case 8:link(3,2);break;case 9:link(0,2);break;
   case 10:if(a+b+c+d>=510){link(1,2);link(3,0)}else{link(1,0);link(3,2)}break;
   case 11:link(1,2);break;case 12:link(3,1);break;case 13:link(0,1);break;case 14:link(3,0);break;
  }
 }
 const loops:Point2[][]=[];
 while(edges.size){
  const start=edges.keys().next().value!;let k=start;const points:Point2[]=[];
  do{points.push(coords.get(k)!);const next=edges.get(k);if(next===undefined)throw Error('open contour');edges.delete(k);k=next}while(k!==start);
  if(points.length>=3&&Math.abs(contourArea(points))>1e-5)loops.push(points);
 }
 return loops;
}
/** Locally relax pixel-scale wiggles, retaining large-angle corners. The
 * displacement is bounded in sample units; large-scale shape is unchanged. */
export function relaxContour(points:Point2[],samplesPerMm:number):Point2[]{
 if(points.length<12||Math.abs(contourArea(points))<20)return points;
 let current=points;
 for(let pass=0;pass<3;pass++){
  const n=current.length;
  current=current.map((p,i)=>{
   const a=current[(i+n-1)%n],b=current[(i+1)%n],l=current[(i+n-3)%n],r=current[(i+3)%n];
   const u=[p[0]-l[0],p[1]-l[1]],v=[r[0]-p[0],r[1]-p[1]];
   const dot=(u[0]*v[0]+u[1]*v[1])/(Math.hypot(...u)*Math.hypot(...v)||1);
   if(dot<.45)return p;
   const x=(a[0]+2*p[0]+b[0])/4,y=(a[1]+2*p[1]+b[1])/4,original=points[i];
   const dx=x-original[0],dy=y-original[1],f=Math.min(1,.65/(Math.hypot(dx,dy)||1));
   return [original[0]+dx*f,original[1]+dy*f];
  });
 }
 // At least .004 mm separation prevents serialization quantization collapsing
 // short edges. Keep coordinates in sample space until extrusion.
 const eps=.004*samplesPerMm;
 const compact:Point2[]=[];
 for(const p of current)if(!compact.length||Math.hypot(p[0]-compact[compact.length-1][0],p[1]-compact[compact.length-1][1])>=eps)compact.push(p);
 if(compact.length>3&&Math.hypot(compact[0][0]-compact.at(-1)![0],compact[0][1]-compact.at(-1)![1])<eps)compact.pop();
 const reduced=simplifyClosedContour(compact,.22);
 return reduced.length>=3&&Math.sign(contourArea(reduced))===Math.sign(contourArea(points))?reduced:points;
}
