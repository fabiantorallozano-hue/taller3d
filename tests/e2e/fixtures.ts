import {test as base,expect,type Page} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import {readStoredZip} from '../helpers/zip';
export const test=base.extend<{offlineFonts:void;noPageErrors:void}>({
 offlineFonts:[async({page},use)=>{await page.route(/https:\/\/fonts\.(googleapis|gstatic)\.com\//,route=>route.abort());await use()},{auto:true}],
 noPageErrors:[async({page},use)=>{const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));await use();expect(errors).toEqual([])},{auto:true}]
});
export {expect};
export async function openEditor(page:Page,id:string,webgl=true){
 await page.goto('/?m='+id);
 await expect(page.locator('#d-title')).toBeVisible();
 await expect(page.locator('#v-measure')).toBeVisible();
 await expect(page.locator('#v-loading')).toHaveCount(0);
 await expect(page.locator(webgl?'#d-view canvas':'#d-view .stage')).toBeAttached();
}
export async function waitPreview(page:Page){await expect(page.locator('#v-loading')).toHaveCount(0);await expect(page.locator('#v-measure')).toBeVisible()}
export async function downloadModel(page:Page){
 const [download]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'Descargar .3mf'}).click()]);
 expect(await download.failure()).toBeNull();const file=await download.path();expect(file).not.toBeNull();
 const zip=readStoredZip(await readFile(file!));expect([...zip.keys()].sort()).toEqual(['3D/3dmodel.model','Metadata/model_settings.config','Metadata/project_settings.config','[Content_Types].xml','_rels/.rels'].sort());
 const xml=zip.get('3D/3dmodel.model')!.toString('utf8');const root=xml;const settings=zip.get('Metadata/model_settings.config')!.toString('utf8');const palette=JSON.parse(zip.get('Metadata/project_settings.config')!.toString('utf8')).filament_colour as string[];expect(root).not.toContain('p:path=');expect(palette.length).toBeGreaterThanOrEqual(1);expect(xml).not.toMatch(/NaN|Infinity|undefined/);
 // Parse the actual downloaded XML, rather than accepting a ZIP signature alone.
 const model=await page.evaluate(({xml,root,settings,palette})=>{
  const doc=new DOMParser().parseFromString(xml,'application/xml');
  if(doc.querySelector('parsererror'))return {valid:false,meshes:0,colors:0,parts:[],unit:'',build:0};
  const rootDoc=new DOMParser().parseFromString(root,'application/xml'),config=new DOMParser().parseFromString(settings,'application/xml');
  const all=(tag:string)=>Array.from(doc.getElementsByTagNameNS('*',tag));
  const rootAll=(tag:string)=>Array.from(rootDoc.getElementsByTagNameNS('*',tag));
  const objects=all('object'),ids=new Set(objects.map(o=>o.getAttribute('id'))),parts:string[]=[];let valid=ids.size===objects.length;
  const meshes=all('mesh');
  for(const mesh of meshes){
   const verts=Array.from(mesh.getElementsByTagNameNS('*','vertex')),tris=Array.from(mesh.getElementsByTagNameNS('*','triangle'));parts.push(mesh.parentElement?.getAttribute('name')||'');
   valid&&=verts.length>=3&&tris.length>0&&verts.every(v=>['x','y','z'].every(k=>v.hasAttribute(k)&&Number.isFinite(Number(v.getAttribute(k)))));
   valid&&=tris.every(t=>['v1','v2','v3'].every(k=>t.hasAttribute(k)&&Number.isInteger(Number(t.getAttribute(k)))&&Number(t.getAttribute(k))>=0&&Number(t.getAttribute(k))<verts.length));
  }
  const build=rootAll('item');const rootIds=new Set(rootAll('object').map(o=>o.getAttribute('id')));valid&&=rootAll('component').every(e=>ids.has(e.getAttribute('objectid')))&&build.every(e=>rootIds.has(e.getAttribute('objectid')));const configParts=Array.from(config.getElementsByTagName('part'));valid&&=!rootDoc.querySelector('parsererror')&&!config.querySelector('parsererror')&&configParts.length===meshes.length&&configParts.every(p=>ids.has(p.getAttribute('id'))&&Number(p.querySelector('metadata[key="extruder"]')?.getAttribute('value'))>=1&&Number(p.querySelector('metadata[key="extruder"]')?.getAttribute('value'))<=palette.length);
  const colors=all('base').filter(e=>/^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(e.getAttribute('displaycolor')||'')).length;
  return {valid,meshes:meshes.length,colors,parts,unit:doc.documentElement.getAttribute('unit'),build:build.length};
 },{xml,root,settings,palette});
 expect(model.valid).toBe(true);expect(model.meshes).toBeGreaterThanOrEqual(2);expect(model.colors).toBeGreaterThanOrEqual(2);expect(model.unit).toBe('millimeter');expect(model.build).toBeGreaterThan(0);
 return {name:download.suggestedFilename(),xml,model};
}
