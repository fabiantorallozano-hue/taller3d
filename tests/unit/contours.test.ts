import {describe,it,expect} from 'vitest';
import {traceAlphaContours,contourArea,relaxContour} from '../../src/features/models/services/contours';
describe('subpixel contours',()=>{
 it('traces an outer ring and its hole with opposite orientation',()=>{
  const w=40,h=40,a=new Uint8Array(w*h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const r=Math.hypot(x-19.5,y-19.5);if(r<16&&r>7)a[y*w+x]=255}
  const loops=traceAlphaContours(a,w,h);
  expect(loops).toHaveLength(2);expect(loops.filter(p=>contourArea(p)>0)).toHaveLength(1);
  expect(loops.filter(p=>contourArea(p)<0)).toHaveLength(1);
  expect(loops.flat().some(p=>p.some(x=>x%1!==0))).toBe(true);
  for(const p of loops){const q=relaxContour(p,16);expect(Math.sign(contourArea(q))).toBe(Math.sign(contourArea(p)));expect(Math.abs(contourArea(q)-contourArea(p))).toBeLessThan(Math.abs(contourArea(p))*.04)}
 });
 it('closes shapes on the canvas boundary',()=>{const a=new Uint8Array(100).fill(255);const loops=traceAlphaContours(a,10,10,false);expect(loops).toHaveLength(1);expect(contourArea(loops[0])).toBeGreaterThan(99)});
 it('resolves both diagonal saddle configurations',()=>{for(const a of [[255,0,0,255],[0,255,255,0]]){const loops=traceAlphaContours(Uint8Array.from(a),2,2,false);expect(loops).toHaveLength(1);expect(contourArea(loops[0])).toBeGreaterThan(0)}});
 it('leaves an empty mask empty',()=>expect(traceAlphaContours(new Uint8Array(25),5,5)).toEqual([]));
});
