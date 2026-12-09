// @vitest-environment jsdom
import {describe,it,expect} from 'vitest';
import {compatible3mf} from '../../src/features/models/services/creality-3mf';
import {zipMulti,meshXML} from '../../src/features/models/services/three-mf.js';
import {readStoredZip} from '../helpers/zip';
import {createModel} from '../../src/features/models/services/catalog';
import {qrExport} from '../../src/features/models/services/qr';

describe('Bambu / Creality 3MF compatibility',()=>{
 it('preserves actual QR mesh and assigns distinct filament slots',()=>{
  const base=qrExport(createModel('qrcode'),[256,256,256]);
  const zip=readStoredZip(compatible3mf(base));
  const root=zip.get('3D/3dmodel.model')!.toString();
  const config=zip.get('Metadata/model_settings.config')!.toString();
  const old=readStoredZip(base).get('3D/3dmodel.model')!.toString();
  expect(root.match(/<resources>[\s\S]*?<\/resources>/)?.[0]).toBe(old.match(/<resources>[\s\S]*?<\/resources>/)?.[0]);
  expect(root).toContain('transform="1 0 0 0 1 0 0 0 1 ');
  expect(root).toContain('BambuStudio-02.08.02.61');
  expect(root).toContain('Generado por Taller3D');
  expect(root).not.toContain('p:path=');
  expect(root.match(/<triangle /g)?.length).toBe(old.match(/<triangle /g)?.length);
  expect(config).toMatch(/<part id="2"[^>]*>.*?key="extruder" value="1"/);
  expect(config).toMatch(/<part id="3"[^>]*>.*?key="extruder" value="2"/);
  expect(JSON.parse(zip.get('Metadata/project_settings.config')!.toString())).toMatchObject({filament_colour:['#FFFFFF','#000000'],printer_settings_id:'Bambu Lab A2L 0.4 nozzle',print_settings_id:'0.20mm Standard @BBL A2L',filament_settings_id:['Bambu PLA Basic @BBL A2L 0.4 nozzle','Bambu PLA Basic @BBL A2L 0.4 nozzle'],filament_type:['PLA','PLA'],filament_ids:['GFA00','GFA00']});
  for(const name of ['3D/3dmodel.model','Metadata/model_settings.config','[Content_Types].xml']){
   expect(new DOMParser().parseFromString(zip.get(name)!.toString(),'application/xml').getElementsByTagName('parsererror').length).toBe(0);
  }
 });
 it('reuses slots for repeated colours and rejects invalid input',()=>{
  const mesh=meshXML([[0,0,0],[1,0,0],[0,1,0]],1,0);
  const model='<model xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02"><resources><basematerials id="1"><base name="red" displaycolor="#FF0000FF"/></basematerials><object id="2" pid="1" pindex="0" name="A">'+mesh+'</object><object id="3" pid="1" pindex="0" name="B">'+mesh+'</object><object id="4"><components><component objectid="2"/><component objectid="3"/></components></object></resources><build><item objectid="4"/></build></model>';
  const bytes=zipMulti([{name:'3D/3dmodel.model',data:model},{name:'[Content_Types].xml',data:'<Types></Types>'},{name:'_rels/.rels',data:'<Relationships/>'}]);
  const result=readStoredZip(compatible3mf(bytes));
  expect(JSON.parse(result.get('Metadata/project_settings.config')!.toString()).filament_colour).toEqual(['#FF0000']);
  expect(result.get('Metadata/model_settings.config')!.toString().match(/key="extruder" value="1"/g)).toHaveLength(3);
  expect(()=>compatible3mf(new Uint8Array())).toThrow();
 });
});
