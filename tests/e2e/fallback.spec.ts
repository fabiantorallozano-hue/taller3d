import {test,expect,openEditor,downloadModel,waitPreview} from './fixtures';
test('works without WebGL and still exports a custom model',async({page})=>{
 await openEditor(page,'vicky',false);await expect(page.locator('#d-view canvas')).toHaveCount(0);
 await page.locator('#m-font').selectOption('Arial');await page.locator('#m-text').fill('Ana Ñ');await waitPreview(page);
 const result=await downloadModel(page);expect(result.name).toBe('vicky-ana-n.3mf');
 await page.getByRole('button',{name:'Superior'}).click();await expect(page.locator('#d-view .stage')).toBeAttached();
});
