import {test,expect,openEditor,downloadModel,waitPreview} from './fixtures';
test('QR settings, two-color 3MF and persistence',async({page})=>{
 await openEditor(page,'qrcode');await expect(page.locator('#v-measure')).toHaveText('62 × 62 × 2,4 mm');
 await expect(page.getByLabel('Enlace o texto')).toHaveValue('https://makerworld.com/en');
 await expect(page.locator('#font-gallery')).toHaveCount(0);
 await page.getByLabel('Enlace o texto').fill('https://example.com/qr');
 await page.getByLabel('Corrección de errores').selectOption('H');
 await page.getByLabel(/Tamaño de la placa/).fill('80');
 await page.locator('#m-cl').fill('#123456');
 await waitPreview(page);
 const result=await downloadModel(page);expect(result.name).toBe('codigo-qr.3mf');expect(result.model.parts).toEqual(['Base','Codigo QR']);expect(result.xml).toContain('#123456FF');
 await page.reload();await expect(page.getByLabel('Enlace o texto')).toHaveValue('https://example.com/qr');await expect(page.getByLabel('Corrección de errores')).toHaveValue('H');
 await page.getByRole('button',{name:'Restaurar diseño original'}).click();await expect(page.getByLabel('Enlace o texto')).toHaveValue('https://makerworld.com/en');
 await page.getByLabel('Enlace o texto').fill('');await page.getByRole('button',{name:'Descargar .3mf'}).click();await expect(page.locator('#d-3mfmsg')).toContainText('Introduce un enlace o texto');
});
