import {test,expect,openEditor,waitPreview,downloadModel} from './fixtures';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
test('Bubble follows the catalog renderer, edits a name and downloads the new rounded model',async({page})=>{
 await openEditor(page,'maria');
 await expect(page.locator('#d-title')).toContainText('Vicky');
 await expect(page.locator('#font-gallery').getByRole('button',{name:'Bagel Fat One',exact:true})).toHaveAttribute('aria-pressed','true');
 const before=await page.locator('#v-measure').textContent();
 await page.locator('#m-text').fill('Valentina');
 await expect(page.locator('#d-title')).toContainText('Valentina');
 await expect(page.locator('#v-measure')).not.toHaveText(before!);
 await waitPreview(page);
 await page.locator('#m-cl').fill('#123456');
 await page.locator('#m-cb').fill('#ea74db');
 await waitPreview(page);
 const {name,xml}=await downloadModel(page);
 expect(name).toBe('llavero-bubble-valentina.3mf');
 expect(xml).toContain('#123456');expect(xml).toContain('#EA74DB');
 const curve=await page.evaluate(xml=>{
  const doc=new DOMParser().parseFromString(xml,'application/xml');
  const objects=Array.from(doc.getElementsByTagNameNS('*','object'));
  const letters=objects.find(o=>o.getAttribute('name')==='Letras')!;
  const verts=Array.from(letters.getElementsByTagNameNS('*','vertex'));
  const z=new Set(verts.map(v=>v.getAttribute('z')));
  const tris=Array.from(letters.getElementsByTagNameNS('*','triangle'));
  const count=new Map<string,number>();
  for(const t of tris){const ids=['v1','v2','v3'].map(k=>Number(t.getAttribute(k)));for(const [a,b] of [[ids[0],ids[1]],[ids[1],ids[2]],[ids[2],ids[0]]]){const k=Math.min(a,b)+','+Math.max(a,b);count.set(k,(count.get(k)||0)+1)}}
  return {levels:z.size,closed:[...count.values()].every(n=>n===2)};
 },xml);
 expect(curve.levels).toBeGreaterThan(10);expect(curve.closed).toBe(true);
 const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#d-original').click()]);
 expect(createHash('sha256').update(await readFile((await download.path())!)).digest('hex')).toBe('553a9a41d93d415a2cacf43820b1bf079e22510fd87141e8458ca3475cba4889');
});

test('Bubble redraws Vicky with different font shapes',async({page})=>{
 await openEditor(page,'maria');
 await expect(page.locator('#m-text')).toHaveValue('Vicky');
 for(const font of ['Arial','Georgia','Courier New']){
  await page.evaluate(font=>{const key='t3d-modelos3',models=JSON.parse(localStorage.getItem(key)!);models.find((m:{id:string})=>m.id==='maria').font=font;localStorage.setItem(key,JSON.stringify(models))},font);
  await openEditor(page,'maria');
  await expect(page.locator('#font-gallery').getByRole('button',{name:font,exact:true})).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('#v-measure')).toContainText('mm');
 }
});
