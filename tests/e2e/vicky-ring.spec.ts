import {test,expect,openEditor,downloadModel,waitPreview} from './fixtures';

// A fixed eyelet with a long connecting stroke used to extend well beyond
// the actual lettering, leaving an unwanted stalk.
for(const [name,font,right] of [
 ['Alejandra','Original 3MF',false],
 ['Maximiliano','Arial',true],
] as const){
 test('eyelet joins the name directly: '+name,async({page})=>{
  await openEditor(page,'vicky');
  await page.getByRole('button',{name:font,exact:true}).click();
  await page.locator('#m-text').fill(name);
  if(right)await page.getByRole('checkbox',{name:'Anilla a la derecha'}).check();
  await waitPreview(page);
  const {xml}=await downloadModel(page);
  const result=await page.evaluate(({xml,right})=>{
   const doc=new DOMParser().parseFromString(xml,'application/xml');
   const objects=Array.from(doc.getElementsByTagNameNS('*','object'));
   const base=objects.find(o=>o.getAttribute('name')==='Base')!;
   const text=objects.find(o=>o.getAttribute('name')==='Letras')!;
   const vertices=(el:Element)=>Array.from(el.getElementsByTagNameNS('*','vertex'));
   const extents=(el:Element)=>vertices(el).reduce(([min,max],v)=>{
    const x=Number(v.getAttribute('x'));return [Math.min(min,x),Math.max(max,x)]
   },[Infinity,-Infinity]);
   const [b0,b1]=extents(base),[t0,t1]=extents(text);
   const v=vertices(base),faces=Array.from(base.getElementsByTagNameNS('*','triangle'));
   const edges=new Map<string,number>(),parents=v.map((_,i)=>i);
   function root(i:number):number{while(parents[i]!==i){parents[i]=parents[parents[i]];i=parents[i]}return i}
   for(const face of faces){
    const ids=['v1','v2','v3'].map(k=>Number(face.getAttribute(k)));
    for(let i=0;i<3;i++){const a=ids[i],b=ids[(i+1)%3];parents[root(a)]=root(b);const k=Math.min(a,b)+':'+Math.max(a,b);edges.set(k,(edges.get(k)||0)+1)}
   }
   const fractional=(el:Element)=>vertices(el).filter(v=>['x','y'].some(k=>Math.abs(Number(v.getAttribute(k))*16-Math.round(Number(v.getAttribute(k))*16))>.02)).length;
   return {subpixelBase:fractional(base),subpixelText:fractional(text),extension:right?b1-t1:t0-b0,openEdges:[...edges.values()].filter(n=>n!==2).length,components:new Set(parents.map((_,i)=>root(i))).size,euler:v.length-edges.size+faces.length};
  },{xml,right});
  // Diameter 4.5 + outer wall 2.25 + clearance .75 = 7.5 mm,
  // allowing for 1/8 mm rasterization. No separate stalk may remain.
  expect(result.extension).toBeGreaterThan(7.1);
  expect(result.extension).toBeLessThan(8);
  expect(result.subpixelBase).toBeGreaterThan(20);
  expect(result.subpixelText).toBeGreaterThan(20);
  expect(result.openEdges).toBe(0);
  expect(result.components).toBe(1);
  expect(result.euler).toBe(0); // one connected solid with a single through-hole
 });
}
