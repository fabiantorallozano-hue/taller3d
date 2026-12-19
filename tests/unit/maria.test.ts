import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {bubbleTriangles,bubbleHeights,indexedBubble} from '../../src/features/models/services/bubble';
import {createModel,fileName} from '../../src/features/models/services/catalog';

describe('Bubble template',()=>{
 it('generates a curved closed solid with counters and separate glyph islands',()=>{
  const width=70,height=45,samples=6,alpha=new Uint8Array(width*height);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
   const circle=Math.hypot(x-22,y-22),island=Math.hypot(x-54,y-13);
   if(circle<18&&circle>8||island<7)alpha[y*width+x]=255;
  }
  const mask={width,height,samples,alpha},origin:[number,number,number]=[0,0,2.7];
  const tris=bubbleTriangles(mask,origin,3.2);
  expect(tris.length).toBeGreaterThan(300);
  const edges=new Map<string,number>(),orient=new Map<string,number>(),z=new Set<number>();let volume=0;
  const key=(p:number[])=>p.join(',');
  for(let i=0;i<tris.length;i+=3){
   const [a,b,c]=tris.slice(i,i+3);z.add(a[2]);z.add(b[2]);z.add(c[2]);
   const ka=key(a),kb=key(b),kc=key(c);
   expect(new Set([ka,kb,kc]).size).toBe(3);
   for(const [u,v] of [[ka,kb],[kb,kc],[kc,ka]]){const k=[u,v].sort().join('|');edges.set(k,(edges.get(k)??0)+1);orient.set(k,(orient.get(k)??0)+(u<v?1:-1))}
   volume+=(a[0]*(b[1]*c[2]-b[2]*c[1])+a[1]*(b[2]*c[0]-b[0]*c[2])+a[2]*(b[0]*c[1]-b[1]*c[0]))/6;
  }
  expect([...edges.values()].every(n=>n===2)).toBe(true);
  expect([...orient.values()].every(n=>n===0)).toBe(true);
  expect(volume).toBeGreaterThan(0);
  expect(z.size).toBeGreaterThan(12);
  expect(Math.min(...z)).toBeCloseTo(2.7,3);
  expect(Math.max(...z)).toBeLessThanOrEqual(5.9);
  expect(bubbleHeights(mask,3.2)[22*width+22]).toBe(0);
  const indexed=indexedBubble(tris);expect(indexed.indices.length).toBe(tris.length);
  expect(indexed.positions.length/3).toBeLessThan(tris.length/2);
 });
 it('keeps reference archive and allows a new name, font and colors',()=>{
  expect(createHash('sha256').update(readFileSync('public/models/maria.3mf')).digest('hex')).toBe('553a9a41d93d415a2cacf43820b1bf079e22510fd87141e8458ca3475cba4889');
  const model=createModel('maria',{t:'Lucía\nAna',cl:'#123456',cb:'#abcdef'});
  expect(model.t).toBe('Lucía\nAna');expect(model.cl).toBe('#123456');expect(model.font).toBe('Bagel Fat One');expect(model.tipo).toBe('maria');
  expect(fileName(model)).toBe('llavero-bubble-lucia-y-1-mas.3mf');
 });
});
