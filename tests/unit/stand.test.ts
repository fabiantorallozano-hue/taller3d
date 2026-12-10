import {describe,it,expect} from 'vitest';
import {coloredFigure,standGeometry,type StandReference} from '../../src/features/models/services/stand';
import {FIGURES,standFigure,figurePalette,figureRegions,type StandFigure} from '../../src/features/models/services/stand-figures';
import {createModel,fileName} from '../../src/features/models/services/catalog';
import type {Point3} from '../../src/features/models/types';
function meshCheck(tris:Point3[]){
 const edges=new Map<string,number>(),key=(p:Point3)=>p.map(v=>Math.round(v*1000)).join(',');
 let volume=0;
 for(let i=0;i<tris.length;i+=3){const [a,b,c]=tris.slice(i,i+3);const ids=[key(a),key(b),key(c)];expect(new Set(ids).size).toBe(3);
  for(let k=0;k<3;k++){const e=[ids[k],ids[(k+1)%3]].sort().join('|');edges.set(e,(edges.get(e)??0)+1)}
  volume+=(a[0]*(b[1]*c[2]-b[2]*c[1])+a[1]*(b[2]*c[0]-b[0]*c[2])+a[2]*(b[0]*c[1]-b[1]*c[0]))/6;
 }
 return {closed:[...edges.values()].every(n=>n===2),volume};
}
describe('modular controller stand',()=>{
 for(const id of Object.keys(FIGURES).filter(id=>id!=='spiderman') as StandFigure[]){
  it.each([.9,.95,1,1.05])('has a closed figure with the fixed connector: '+id+' (%s)',scale=>{
   const parts=coloredFigure(createModel('standmando',{figure:id,figureScale:scale*100,rel:2})),tris=parts.flatMap(p=>p.tris),peg=tris.filter(p=>p[2]===-2.5);
   expect(parts.length).toBe(figurePalette(id).length);
   for(const p of parts){const m=meshCheck(p.tris);expect(m.closed,p.n).toBe(true);expect(m.volume,p.n).toBeGreaterThan(0)}
   expect(new Set(peg.map(p=>p.join(','))).size).toBe(3);expect(Math.max(...tris.map(p=>p[2]))).toBe(2.5);
   const area=(pts:[number,number][])=>Math.abs(pts.reduce((a,p,i)=>a+p[0]*pts[(i+1)%pts.length][1]-p[1]*pts[(i+1)%pts.length][0],0)/2);
   const pinArea=4.06213379*3.51789474/2;
   expect(parts.reduce((v,p)=>v+meshCheck(p.tris).volume,0)).toBeCloseTo(area(FIGURES[id].front.outline)*scale*scale*2+pinArea*3,2);
   for(const r of figureRegions(FIGURES[id].front))for(const child of r.children??[])for(const [x,y] of child.outline){
    let inside=false;for(let i=0,j=r.outline.length-1;i<r.outline.length;j=i++){const [a,b]=r.outline[i],[c,d]=r.outline[j];if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)inside=!inside;}
    expect(inside,child.label+' within '+r.label).toBe(true);
   }
  });
 }
 it('normalizes unknown figures and names the file',()=>{expect(standFigure('invalid')).toBe('spiderman');expect(standFigure('cloud')).toBe('spiderman');expect(Object.keys(FIGURES)).toHaveLength(8);expect(fileName(createModel('standmando',{figure:'star'}))).toBe('soporte-mando-estrella-de-mario.3mf')});
 it('positions separate pieces and rejects a tiny bed',()=>{const tetra={vertices:[[0,0,0],[10,0,0],[0,10,0],[0,0,10]] as Point3[],triangles:[[0,2,1],[0,1,3],[0,3,2],[1,2,3]] as [number,number,number][]};const src:StandReference={stand:tetra,spider:tetra};const m=createModel('standmando',{figure:'star'}),g=standGeometry(m,[330,320,325],src);expect(g.layout?.cabe).toBe(true);expect(Math.max(...g.parts[0].tris.map(p=>p[0]))).toBeLessThan(Math.min(...g.parts[1].tris.map(p=>p[0])));expect(standGeometry(m,[1,1,1],src).layout?.cabe).toBe(false)});
});
