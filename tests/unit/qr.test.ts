import {describe,it,expect} from 'vitest';
import jsQR from 'jsqr';
import {createModel,fileName} from '../../src/features/models/services/catalog';
import {qrGeometry,qrExport,qrSettings,qrMatrix,QR_DEFAULT} from '../../src/features/models/services/qr';
import type {Point3,Bed} from '../../src/features/models/types';
import {readStoredZip} from '../helpers/zip';
const bed:Bed=[256,256,256];
function closed(tris:Point3[]){
 const edges=new Map<string,number>(),orient=new Map<string,number>();let volume=0;
 for(let i=0;i<tris.length;i+=3){
  const [a,b,c]=tris.slice(i,i+3),keys=[a,b,c].map(v=>v.join(','));
  expect(new Set(keys).size).toBe(3);
  volume+=(a[0]*(b[1]*c[2]-b[2]*c[1])+a[1]*(b[2]*c[0]-b[0]*c[2])+a[2]*(b[0]*c[1]-b[1]*c[0]))/6;
  for(let j=0;j<3;j++){const u=keys[j],v=keys[(j+1)%3],k=[u,v].sort().join('|');edges.set(k,(edges.get(k)||0)+1);orient.set(k,(orient.get(k)||0)+(u<v?1:-1))}
 }
 expect([...edges.values()].every(n=>n===2)).toBe(true);
 expect([...orient.values()].every(n=>n===0)).toBe(true);expect(volume).toBeGreaterThan(0);
}
function decodeMesh(tris:Point3[],size:number,top:number,n:number){
 // Rasterize the actual top triangles at cell centers. The resulting image
 // is decoded by jsQR, independent of the QR creation library.
 const width=(n+8)*6,rgba=new Uint8ClampedArray(width*width*4).fill(255);
 for(let i=0;i<tris.length;i+=3){
  const tri=tris.slice(i,i+3);if(!tri.every(v=>Math.abs(v[2]-top)<.001))continue;
  const [a,b,c]=tri.map(v=>[(v[0]/size+.5)*width,(.5-v[1]/size)*width]);
  const cross=(p:number[],q:number[],x:number,y:number)=>(q[0]-p[0])*(y-p[1])-(q[1]-p[1])*(x-p[0]);
  for(let y=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1])));y<Math.min(width,Math.ceil(Math.max(a[1],b[1],c[1])));y++)for(let x=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0])));x<Math.min(width,Math.ceil(Math.max(a[0],b[0],c[0])));x++){
   const u=cross(a,b,x+.5,y+.5),v=cross(b,c,x+.5,y+.5),w=cross(c,a,x+.5,y+.5);
   if((u>=-1e-8&&v>=-1e-8&&w>=-1e-8)||(u<=1e-8&&v<=1e-8&&w<=1e-8)){const k=(y*width+x)*4;rgba[k]=rgba[k+1]=rgba[k+2]=0}
  }
 }
 return jsQR(rgba,width,width,{inversionAttempts:'dontInvert'})?.data;
}
describe('QR geometry and encoding',()=>{
 it('starts with the reference dimensions and a four-module quiet zone',()=>{
  const model=createModel('qrcode'),s=qrSettings(model),g=qrGeometry(model,bed);
  expect(model.t).toBe(QR_DEFAULT);expect(s.size).toBe(62);expect(s.base+s.rel).toBeCloseTo(2.4);expect(s.margin/s.pitch).toBeCloseTo(4);expect(g.layout).toMatchObject({w:62,h:62,n:1,cabe:true});expect(fileName(model)).toBe('codigo-qr.3mf');
  expect(g.parts.map(p=>p.c)).toEqual(['#ffffff','#000000']);closed(g.parts[0].tris);closed(g.parts[1].tris);
  expect(decodeMesh(g.parts[1].tris,s.size,s.base+s.rel,s.modules.size)).toBe(QR_DEFAULT);
 });
 it.each([['María Ñ · Taller 3D','M'],['https://example.com/qr?x=1&y=2','H'],['Línea 1\nLínea 2','Q']] as const)('decodes actual geometry: %s (%s)',(t,qrCorrection)=>{
  const o=createModel('qrcode',{t,qrCorrection,qrSize:85}),s=qrSettings(o),g=qrGeometry(o,bed);closed(g.parts[1].tris);expect(decodeMesh(g.parts[1].tris,s.size,s.base+s.rel,s.modules.size)).toBe(t);
 });
 it('exports a valid archive with two color parts and no content metadata',()=>{
  const o=createModel('qrcode',{t:'private sample text',cl:'#123456',cb:'#eeeeee'}),z=readStoredZip(qrExport(o,bed)),xml=z.get('3D/3dmodel.model')!.toString();
  expect(z.size).toBe(3);expect(xml).toContain('name="Codigo QR"');expect(xml).toContain('#123456FF');expect(xml).toContain('#EEEEEEFF');expect(xml).not.toContain(o.t);
 });
 it('rejects empty or oversized content, invalid dimensions, small modules and bed overflow',()=>{
  expect(()=>qrMatrix('  ')).toThrow('qr-vacio');expect(()=>qrMatrix('Ñ'.repeat(251))).toThrow('qr-largo');
  expect(()=>qrSettings(createModel('qrcode',{qrSize:151}))).toThrow('qr-medidas');
  expect(()=>qrExport(createModel('qrcode',{t:'x'.repeat(500),qrSize:40,qrCorrection:'H'}),bed)).toThrow('qr-pequeno');
  expect(()=>qrExport(createModel('qrcode'),[60,60,10])).toThrow('no-cabe');
 });
});
