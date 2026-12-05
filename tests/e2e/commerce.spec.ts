import {test,expect} from './fixtures';
test('pricing, profile import/export, persistence and invoice workflow',async({page})=>{
 await page.goto('/#calculadora');await expect(page.locator('#precio')).toContainText('8,25');
 await page.getByLabel('Nombre de la pieza').fill('Soporte 3D');await page.getByLabel('Peso (g)').fill('200');await page.getByLabel('Unidades').fill('3');await page.getByRole('checkbox',{name:/IVA/}).check();
 await expect(page.locator('#precio')).toContainText('13,54');
 await page.getByLabel('Nombre para guardar').fill('PLA Test');await page.getByRole('button',{name:'Guardar perfil'}).click();
 const [file]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'Exportar',exact:true}).click()]);expect(file.suggestedFilename()).toBe('perfiles-taller3d.json');const path=await file.path();expect(path).not.toBeNull();
 await page.getByRole('button',{name:'Eliminar',exact:true}).click();await expect(page.getByLabel('Perfil guardado').locator('option')).toHaveCount(1);
 await page.locator('#pfile').setInputFiles(path!);await expect(page.getByText('1 perfiles importados.')).toBeVisible();
 await page.getByLabel('Perfil guardado').selectOption('PLA Test');
 await page.getByRole('button',{name:'Ver factura'}).click();await expect(page.locator('#doc')).toContainText('Soporte 3D');await expect(page.locator('#doc .big')).toContainText('40,62');
 await page.getByRole('button',{name:'Añadir línea'}).click();await expect(page.getByLabel('Descripción',{exact:true})).toHaveCount(2);
 await page.getByLabel('Nombre comercial (opcional)').fill('Taller prueba');await page.getByRole('button',{name:'Nueva factura'}).click();
 await expect(page.getByLabel('Número',{exact:true})).toHaveValue('2026-002');await expect(page.getByLabel('Descripción',{exact:true})).toHaveCount(1);
 await page.reload();await expect(page.getByLabel('Nombre comercial (opcional)')).toHaveValue('Taller prueba');
});
