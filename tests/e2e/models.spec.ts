import {test,expect,openEditor,downloadModel,waitPreview} from './fixtures';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const cases=[['disco','adorno-navideno-vicky.3mf','75'],['copo','copo-nieve-vicky.3mf','69,5'],['bola','bola-calada-vicky.3mf','75'],['bolalazo','bola-lazo-vicky.3mf','65'],['matricula','matricula-espanola-1234-bcd.3mf','88'],['vicky','llavero-relieve-vicky.3mf','44,1']] as const;
for(const [id,filename,width] of cases){
 test('renders and exports the original '+id,async({page})=>{
  await openEditor(page,id);
  const actual=Number((await page.locator('#v-measure').innerText()).split(' ')[0].replace(',','.'));
  expect(Math.abs(actual-Number(width.replace(',','.')))).toBeLessThanOrEqual(.2+1e-6);
  const result=await downloadModel(page);expect(result.name).toBe(filename);
  if(id==='vicky'){expect(result.model.meshes).toBe(2);const [reference]=await Promise.all([page.waitForEvent('download'),page.getByRole('link',{name:'3MF de referencia'}).click()]);const hash=createHash('sha256').update(await readFile((await reference.path())!)).digest('hex');expect(hash).toBe('68d6961d4fc2f65197e65047ff91c20f2debfa248ace00d2fc57aba07adf10f8')}
  if(id==='matricula')expect(result.model.meshes).toBe(6);
 });
}
test('customizes plate country, exports and restores original',async({page})=>{
 await openEditor(page,'matricula');await page.locator('#m-pais').fill('p');await expect(page.locator('#m-pais')).toHaveValue('P');
 await waitPreview(page);const result=await downloadModel(page);expect(result.model.parts).toContain('Codigo pais');
 await page.reload();await expect(page.locator('#m-pais')).toHaveValue('P');await page.getByRole('button',{name:'Restaurar diseño original'}).click();await expect(page.locator('#m-pais')).toHaveValue('E');
});
test('custom name with accents, persistence and movement at maximum zoom',async({page})=>{
 await openEditor(page,'vicky');await page.getByRole('button',{name:'Arial',exact:true}).click();await page.locator('#m-text').fill('María Ñ');
 await page.getByRole('checkbox',{name:'Anilla a la derecha'}).check();await waitPreview(page);
 const result=await downloadModel(page);expect(result.name).toBe('llavero-relieve-maria-n.3mf');
 const view=page.locator('#d-view');await view.scrollIntoViewIfNeeded();const box=(await view.boundingBox())!;
 const camera=()=>view.evaluate(el=>({...((el as unknown as {_v:Record<string,number>})._v)}));
 await page.mouse.move(box.x+box.width*.5,box.y+box.height*.45);
 for(let i=0;i<15;i++)await page.mouse.wheel(0,-300);
 await expect.poll(async()=>(await camera()).z).toBe(7);
 await page.getByRole('button',{name:'Mover',exact:true}).click();await expect(page.getByRole('button',{name:'Mover',exact:true})).toHaveAttribute('aria-pressed','true');
 const before=await camera();await page.mouse.move(box.x+box.width*.4,box.y+box.height*.4);await page.mouse.down();await page.mouse.move(box.x+box.width*.55,box.y+box.height*.48,{steps:5});await page.mouse.up();
 const after=await camera();expect([after.rx,after.rz]).toEqual([before.rx,before.rz]);expect([after.tx,after.ty,after.th]).not.toEqual([before.tx,before.ty,before.th]);
 await page.getByRole('button',{name:'Centrar'}).click();await expect.poll(async()=>(await camera()).z).toBe(1);
 await page.reload();await expect(page.locator('#m-text')).toHaveValue('María Ñ');await page.getByRole('button',{name:'Restaurar diseño original'}).click();await expect(page.locator('#m-text')).toHaveValue('Vicky');
});
