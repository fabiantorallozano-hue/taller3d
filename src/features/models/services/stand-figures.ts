type P=[number,number];
export type FigureShape={outline:P[];holes?:P[][]};
export type FigureRegion={key:string;label:string;color:string;outline:P[];children?:FigureRegion[]};
type Definition={label:string;group:string;front:FigureRegion};
const ellipse=(x:number,y:number,rx:number,ry:number,n=64):P[]=>Array.from({length:n},(_,i)=>[x+rx*Math.cos(i*2*Math.PI/n),y+ry*Math.sin(i*2*Math.PI/n)]);
const rect=(x0:number,y0:number,x1:number,y1:number):P[]=>[[x0,y0],[x1,y0],[x1,y1],[x0,y1]];
const rounded=(p:P[],fraction=.12):P[]=>p.flatMap((b,i)=>{const a=p[(i+p.length-1)%p.length],c=p[(i+1)%p.length],u=[b[0]+(a[0]-b[0])*fraction,b[1]+(a[1]-b[1])*fraction],v=[b[0]+(c[0]-b[0])*fraction,b[1]+(c[1]-b[1])*fraction];return Array.from({length:7},(_,k)=>{const t=k/6,s=1-t;return [s*s*u[0]+2*s*t*b[0]+t*t*v[0],s*s*u[1]+2*s*t*b[1]+t*t*v[1]] as P})});
const region=(key:string,label:string,color:string,outline:P[],children:FigureRegion[]=[]):FigureRegion=>({key,label,color,outline,children});
const star=rounded(Array.from({length:10},(_,i)=>{const a=Math.PI/2+i*Math.PI/5,r=i%2?10.3:22;return [r*Math.cos(a),r*Math.sin(a)] as P}),.14);
const arc=(r:number,a:number,b:number,n=32):P[]=>Array.from({length:n+1},(_,i)=>{const t=a+(b-a)*i/n;return [r*Math.cos(t),r*Math.sin(t)]});
const topBall:P[]=[...arc(19,Math.asin(2.1/19),Math.PI-Math.asin(2.1/19),48),...arc(6.6,Math.PI-Math.asin(2.1/6.6),Math.asin(2.1/6.6),24)];
const ghost:P[]=[[-19,-18],[-19,0],...arc(19,Math.PI,0,48).slice(1),[19,-18],[12,-12],[6,-18],[0,-12],[-6,-18],[-12,-12]];
const mushroom=rounded([[-12,-19],[-17,-15],[-17,-4],[-21,-1],[-22,5],[-19,12],[-13,19],[-5,22],[5,22],[13,19],[19,12],[22,5],[21,-1],[17,-4],[17,-15],[12,-19]],.32);
const cap=rounded([[-18,-2],[-20,4],[-17,11],[-12,17],[-5,20],[5,20],[12,17],[17,11],[20,4],[18,-2],[10,-4],[-10,-4]],.30);
const face=rounded([[-14,-6],[14,-6],[15,-14],[11,-17],[-11,-17],[-15,-14]],.25);
const bat:P[]=[[-19,7],[-13,5],[-8,7],[-5,3],[-3,4],[-3,9],[0,6],[3,9],[3,4],[5,3],[8,7],[13,5],[19,7],[16,-2],[11,-4],[7,-9],[3,-7],[0,-12],[-3,-7],[-7,-9],[-11,-4],[-16,-2]];
const invader:P[]=[[-20,-12],[-20,4],[-15,4],[-15,10],[-10,10],[-10,17],[-5,17],[-5,10],[5,10],[5,17],[10,17],[10,10],[15,10],[15,4],[20,4],[20,-12],[15,-12],[15,-5],[10,-5],[10,-15],[3,-15],[3,-9],[-3,-9],[-3,-15],[-10,-15],[-10,-5],[-15,-5],[-15,-12]];
const dark='#171921',white='#ffffff';
export const FIGURES:Record<'spiderman'|'pokeball'|'star'|'invader'|'ghost'|'mushroom'|'batman'|'creeper',Definition>={
 spiderman:{label:'Spider-Man',group:'Series y cine',front:region('body','Araña','#e12635',[])},
 pokeball:{label:'Poké Ball',group:'Videojuegos',front:region('rim','Contorno y banda',dark,ellipse(0,0,21,21),[
  region('red','Parte superior','#e72b39',topBall),region('white','Parte inferior y botón',white,topBall.map(([x,y])=>[x,-y])),region('white','Parte inferior y botón',white,ellipse(0,0,4.7,4.7))])},
 star:{label:'Estrella de Mario',group:'Videojuegos',front:region('body','Estrella','#ffd52b',star,[region('eyes','Ojos',dark,ellipse(-4.3,3,1.5,4.2,32)),region('eyes','Ojos',dark,ellipse(4.3,3,1.5,4.2,32))])},
 invader:{label:'Space Invader',group:'Videojuegos',front:region('body','Alien','#6bd943',invader,[region('eyes','Ojos',dark,rect(-10,1,-5,6)),region('eyes','Ojos',dark,rect(5,1.15,10,6.15))])},
 ghost:{label:'Fantasma de Pac-Man',group:'Videojuegos',front:region('body','Cuerpo','#ed3346',ghost,[
  region('white','Ojos',white,ellipse(-7,5,5.1,7.2),[region('pupils','Pupilas','#284bd4',ellipse(-5.4,4.6,2.4,3.8,32))]),
  region('white','Ojos',white,ellipse(7,5.2,5.1,7.2),[region('pupils','Pupilas','#284bd4',ellipse(8.6,4.8,2.4,3.8,32))])])},
 mushroom:{label:'Champiñón de Mario',group:'Videojuegos',front:region('outline','Contorno',dark,mushroom,[
  region('cap','Sombrero','#e42a38',cap,[region('spots','Manchas',white,ellipse(0,9,6.5,7.1)),region('spots','Manchas',white,ellipse(-13,6,3.4,5)),region('spots','Manchas',white,ellipse(13,6.1,3.4,5))]),
  region('face','Cara','#ffdfb1',face,[region('outline','Contorno y ojos',dark,ellipse(-5,-11,1.5,3,24)),region('outline','Contorno y ojos',dark,ellipse(5,-11.2,1.5,3,24))])])},
 batman:{label:'Batman',group:'Series y cine',front:region('body','Óvalo','#ffd32a',ellipse(0,0,23,15.5),[region('bat','Murciélago',dark,rounded(bat,.08))])},
 creeper:{label:'Creeper de Minecraft',group:'Videojuegos',front:region('body','Cara verde','#78b844',rect(-20,-20,20,20),[
  region('face','Ojos y boca','#192b17',rect(-13,4,-5,12)),region('face','Ojos y boca','#192b17',rect(5,4.2,13,12.2)),region('face','Ojos y boca','#192b17',[[-8,-15],[-3,-15],[-3,-10],[3,-10],[3,-15],[8,-15],[8,-4],[4,-4],[4,0],[-4,0],[-4,-4],[-8,-4]]),
  region('pixels','Píxeles verdes','#a3d66b',rect(-18,14,-13,18)),region('pixels','Píxeles verdes','#a3d66b',rect(13,-18,18,-13)),region('pixels','Píxeles verdes','#a3d66b',rect(-18,-10,-14,-5))])},
};
export type StandFigure=keyof typeof FIGURES;
export type FigureColors=Partial<Record<StandFigure,Record<string,string>>>;
export function isStandFigure(v:unknown):v is StandFigure{return typeof v==='string'&&Object.prototype.hasOwnProperty.call(FIGURES,v)}
export function standFigure(v:unknown):StandFigure{return isStandFigure(v)?v:'spiderman'}
export function figureRegions(root:FigureRegion):FigureRegion[]{return [root,...(root.children??[]).flatMap(figureRegions)]}
export function figurePalette(id:StandFigure){return [...new Map(figureRegions(FIGURES[id].front).map(r=>[r.key,{key:r.key,label:r.label,color:r.color}])).values()]}
export function figureColor(id:StandFigure,key:string,colors?:FigureColors,spiderColor?:string){const def=figurePalette(id).find(p=>p.key===key)?.color??dark;const value=colors?.[id]?.[key]??(id==='spiderman'?spiderColor:undefined);return typeof value==='string'&&/^#[a-f0-9]{6}$/i.test(value)?value:def}
export function figurePath(shape:FigureShape){return [shape.outline,...(shape.holes??[])].map(p=>p.map(([x,y],i)=>(i?'L':'M')+x+' '+(-y)).join(' ')+'Z').join(' ')}
export function regionPath(r:FigureRegion){return figurePath({outline:r.outline,holes:r.children?.map(c=>c.outline)})}
