/** Display quality and bounded contour simplification; no DOM or Three dependency. */
export type Point2 = [number, number];
function distanceSquared(p:Point2,a:Point2,b:Point2):number{
 const dx=b[0]-a[0],dy=b[1]-a[1],l=dx*dx+dy*dy;
 const t=l?Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/l)):0;
 return (p[0]-a[0]-t*dx)**2+(p[1]-a[1]-t*dy)**2;
}
function signedArea(points:Point2[]){
 let area=0;for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length];area+=a[0]*b[1]-b[0]*a[1]}return area/2;
}
/** Remove pixel-sized staircase turns without moving retained vertices.
 * Keep extrema, orientation and area; the extrusion validates its edges too. */
export function simplifyClosedContour(points:Point2[],tolerance=.8):Point2[]{
 if(points.length<=8||Math.abs(signedArea(points))<16)return points;
 const n=points.length,extrema=[0,0,0,0];
 for(let i=1;i<n;i++){
  if(points[i][0]<points[extrema[0]][0])extrema[0]=i;
  if(points[i][0]>points[extrema[1]][0])extrema[1]=i;
  if(points[i][1]<points[extrema[2]][1])extrema[2]=i;
  if(points[i][1]>points[extrema[3]][1])extrema[3]=i;
 }
 const anchors=[...new Set([0,...extrema])].sort((a,b)=>a-b),keep=new Set(anchors);
 const limit=tolerance*tolerance;
 for(let j=0;j<anchors.length;j++){
  const start=anchors[j],end=j+1<anchors.length?anchors[j+1]:n,stack:[number,number][]=[[start,end]];
  while(stack.length){
   const [a,b]=stack.pop()!;if(b-a<2)continue;
   let far=-1,dist=limit;
   for(let i=a+1;i<b;i++){const d=distanceSquared(points[i%n],points[a%n],points[b%n]);if(d>dist){dist=d;far=i}}
   if(far!==-1){keep.add(far%n);stack.push([a,far],[far,b])}
  }
 }
 const reduced=points.filter((_,i)=>keep.has(i));
 const clean=reduced.filter((p,i)=>{
  const a=reduced[(i+reduced.length-1)%reduced.length],b=reduced[(i+1)%reduced.length];
  return (p[0]-a[0])*(b[1]-p[1])!==(p[1]-a[1])*(b[0]-p[0]);
 });
 const oldArea=signedArea(points),newArea=signedArea(clean);
 return clean.length>=3&&Math.sign(newArea)===Math.sign(oldArea)&&Math.abs(newArea-oldArea)<=Math.max(1.5,Math.abs(oldArea)*.03)?clean:points;
}
/** Smooth only wall normals that meet at a shallow angle, retaining caps,
 * sharp corners and the actual mesh coordinates. Deduplicate face directions
 * so triangulation density does not bias the averaged normal. */
export function smoothWallNormals(positions:Float32Array,normals:Float32Array,creaseDegrees=40):void{
 const groups=new Map<string,number[]>(),cos=Math.cos(creaseDegrees*Math.PI/180);
 for(let i=0;i<positions.length;i+=3){
  if(Math.abs(normals[i+1])>.08)continue;
  const key=Math.round(positions[i]*1000)+','+Math.round(positions[i+1]*1000)+','+Math.round(positions[i+2]*1000);
  const group=groups.get(key);if(group)group.push(i);else groups.set(key,[i]);
 }
 for(const ids of groups.values()){
  if(ids.length<2)continue;
  const directions:number[][]=[],mapping:number[]=[];
  for(const i of ids){
   const x=normals[i],y=normals[i+1],z=normals[i+2];
   let index=directions.findIndex(d=>d[0]*x+d[1]*y+d[2]*z>.999999);
   if(index<0){index=directions.length;directions.push([x,y,z])}mapping.push(index);
  }
  if(directions.length<2)continue;
  const averages=directions.map(([x,y,z])=>{
   let a=0,b=0,c=0;
   for(const d of directions)if(d[0]*x+d[1]*y+d[2]*z>=cos){a+=d[0];b+=d[1];c+=d[2]}
   const len=Math.hypot(a,b,c)||1;return [a/len,b/len,c/len];
  });
  ids.forEach((i,j)=>normals.set(averages[mapping[j]],i));
 }
}
/** Supersample normal displays; cap render buffer size for large windows. */
export function renderPixelRatio(width:number,height:number,dpr:number,maxBuffer=4096):number{
 return Math.min(2.5,Math.max(2,dpr||1),Math.sqrt(4_000_000/Math.max(1,width*height)),maxBuffer/Math.max(1,width,height));
}
