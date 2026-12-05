import {describe,it,expect} from 'vitest';
import {simplifyClosedContour,smoothWallNormals,renderPixelRatio,type Point2} from '../../src/features/models/services/mesh-quality';
describe('mesh quality',()=>{
 it('simplifies diagonal raster stairs while retaining shape extrema',()=>{
  const points:Point2[]=[[0,0],[40,0],[40,40]];
  for(let i=40;i>0;i--)points.push([i-1,i],[i-1,i-1]);
  points.pop();
  const out=simplifyClosedContour(points);
  expect(out.length).toBeLessThan(points.length);
  expect(Math.min(...out.map(p=>p[0]))).toBe(0);
  expect(Math.max(...out.map(p=>p[1]))).toBe(40);
 });
 it('preserves a small sharp polygon unchanged',()=>{
  const points:Point2[]=[[0,0],[4,0],[4,4],[0,4]];
  expect(simplifyClosedContour(points)).toEqual(points);
 });
 it('smooths adjacent curved wall faces but preserves planar caps and right angles',()=>{
  const p=new Float32Array(15),a=Math.PI/6;
  const n=new Float32Array([1,0,0,Math.cos(a),0,Math.sin(a),1,0,0,0,1,0,0,0,-1]);
  smoothWallNormals(p,n);
  expect(n[0]).toBeCloseTo(Math.cos(a/2),5);expect(n[2]).toBeCloseTo(Math.sin(a/2),5);
  expect(n[3]).toBeCloseTo(n[0],5);
  expect([...n.slice(9,12)]).toEqual([0,1,0]);expect([...n.slice(12)]).toEqual([0,0,-1]);
  expect([...p]).toEqual(Array(15).fill(0));
 });
 it('uses supersampling while respecting pixel and texture budgets',()=>{
  expect(renderPixelRatio(800,600,1)).toBe(2);
  expect(renderPixelRatio(600,400,3)).toBe(2.5);
  const ratio=renderPixelRatio(3840,2160,2);
  expect(3840*2160*ratio*ratio).toBeLessThanOrEqual(4_000_001);
  expect(3840*ratio).toBeLessThanOrEqual(4096);
 });
});
