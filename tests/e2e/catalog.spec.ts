import {test,expect} from './fixtures';
test('catalog filtering, recommendations and direct calculator lazy loading',async({page})=>{
 await page.goto('/#calculadora');await expect(page.locator('#precio')).toBeVisible();await expect(page.locator('#m-out')).toHaveCount(0);
 await page.getByRole('tab',{name:'Modelos personalizados'}).click();
 const cards=page.locator('#m-out .model');await expect(cards).toHaveCount(7);
 await expect(page.locator('#m-out img')).toHaveCount(7);
 await page.getByRole('button',{name:'Navidad',exact:true}).click();await expect(cards).toHaveCount(4);
 await page.getByRole('button',{name:'Llaveros',exact:true}).click();await expect(cards).toHaveCount(2);
 await page.getByRole('button',{name:'Utilidades',exact:true}).click();await expect(cards).toHaveCount(1);await expect(cards.first()).toContainText('QR');
 await page.getByRole('button',{name:'Llaveros',exact:true}).click();
 await cards.filter({hasText:'Matrícula española personalizable'}).click();
 await expect(page).toHaveURL(/\?m=matricula/);await expect(page.locator('#recs-out .model')).toHaveCount(5);
 await page.getByRole('link',{name:'Taller 3D'}).click();await expect(page.locator('#m-out .model')).toHaveCount(7);
});
