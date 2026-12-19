import {test,expect,openEditor,downloadModel,waitPreview} from './fixtures';
test('works without WebGL and still exports a custom model',async({page})=>{
 await openEditor(page,'vicky',false);await expect(page.locator('#d-view canvas')).toHaveCount(0);
 await page.getByRole('button',{name:'Arial',exact:true}).click();await page.locator('#m-text').fill('Ana Ñ');await waitPreview(page);
 const result=await downloadModel(page);expect(result.name).toBe('llavero-relieve-ana-n.3mf');
 await page.getByRole('button',{name:'Superior'}).click();await expect(page.locator('#d-view .stage')).toBeAttached();
});

test('QR works without WebGL',async({page})=>{
 await openEditor(page,'qrcode',false);
 await page.getByLabel('Enlace o texto').fill('https://example.com');
 await waitPreview(page);
 const result=await downloadModel(page);expect(result.model.parts).toEqual(['Base','Codigo QR']);
});

test('Bubble uses the layered preview without WebGL',async({page})=>{
 await openEditor(page,'maria',false);
 await expect(page.locator('#d-view .pc')).toHaveCount(1);
 await page.locator('#m-text').fill('Lucía\nAna');
 await expect(page.locator('#d-title')).toContainText('2 piezas');
 await expect(page.locator('#d-view .pc')).toHaveCount(2);
 await expect(page.locator('#v-measure')).toBeVisible();
});
