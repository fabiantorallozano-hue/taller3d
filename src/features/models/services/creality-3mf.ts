import {zipMulti} from './three-mf.js';

const core='http://schemas.microsoft.com/3dmanufacturing/core/2015/02';
const header='<?xml version="1.0" encoding="UTF-8"?>';
const escapeXml=(s:string)=>s.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');

// Only accepts the uncompressed ZIP written by Taller3D itself.
function storedEntries(bytes:Uint8Array){
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),decoder=new TextDecoder(),entries=new Map<string,Uint8Array>();
 let offset=0;
 while(offset+30<=bytes.length&&view.getUint32(offset,true)===0x04034b50){
  if(view.getUint16(offset+8,true)!==0||(view.getUint16(offset+6,true)&8)!==0)throw new Error('3MF interno no compatible');
  const size=view.getUint32(offset+18,true),nameLen=view.getUint16(offset+26,true),extraLen=view.getUint16(offset+28,true),start=offset+30+nameLen+extraLen;
  if(start+size>bytes.length)throw new Error('3MF interno incompleto');
  entries.set(decoder.decode(bytes.subarray(offset+30,offset+30+nameLen)),bytes.subarray(start,start+size));
  offset=start+size;
 }
 return entries;
}

/** Combine standard 3MF material colors with Bambu/Creality part and filament metadata without changing the original meshes. */
export function compatible3mf(standard:Uint8Array):Uint8Array{
 const files=storedEntries(standard),source=files.get('3D/3dmodel.model');
 if(!source)throw new Error('Falta el modelo 3MF');
 const xml=new DOMParser().parseFromString(new TextDecoder().decode(source),'application/xml');
 if(xml.getElementsByTagName('parsererror').length)throw new Error('Modelo 3MF no válido');
 const resources=xml.getElementsByTagNameNS(core,'resources')[0];
 const build=xml.getElementsByTagNameNS(core,'build')[0];
 if(!resources||!build)throw new Error('Modelo 3MF incompleto');
 const children=(el:Element,tag:string)=>Array.from(el.children).filter(x=>x.localName===tag);
 const objects=children(resources,'object'),materials=children(resources,'basematerials');
 const palette:string[]=[];
 const meshParts=new Map(objects.filter(o=>children(o,'mesh').length).map(o=>[o.getAttribute('id')!,o]));
 const colorsFor=(part:Element)=>{
  const group=materials.find(m=>m.getAttribute('id')===part.getAttribute('pid'));
  const base=group&&children(group,'base')[Number(part.getAttribute('pindex'))];
  const hex=base?.getAttribute('displaycolor')?.slice(0,7).toUpperCase();
  if(!hex||!/^#[0-9A-F]{6}$/.test(hex))throw new Error('Color de pieza no válido');
  let slot=palette.indexOf(hex);
  if(slot<0){slot=palette.length;palette.push(hex)}
  return slot+1;
 };
 const items=children(build,'item');
 if(items.length!==1)throw new Error('Disposición 3MF no compatible');
 const root=objects.find(o=>o.getAttribute('id')===items[0].getAttribute('objectid'));
 if(!root)throw new Error('Objeto principal no encontrado');
 const group=children(root,'components')[0];
 if(!group)throw new Error('Componentes no encontrados');
 const parts=children(group,'component').map(c=>{
  const id=c.getAttribute('objectid')!,mesh=meshParts.get(id);
  if(!mesh)throw new Error('Pieza no encontrada');
  return {id,name:mesh.getAttribute('name')||'Pieza '+id,slot:colorsFor(mesh)};
 });
 if(!parts.length)throw new Error('No hay piezas');
 const rootId=root.getAttribute('id')!,name=root.getAttribute('name')||'Taller3D';
 // Bambu skips project colors for unrecognized generator versions. Use the same
 // compatibility marker as the original reference 3MF, while identifying Taller3D separately.
 let model=new TextDecoder().decode(source).replace(/<model\b([^>]*)>/, '<model$1 xmlns:BambuStudio="http://schemas.bambulab.com/package/2021">').replace(/<metadata name="Application">[^<]*<\/metadata>/,'<metadata name="Application">BambuStudio-02.08.02.61</metadata><metadata name="BambuStudio:3mfVersion">1</metadata><metadata name="Title">'+escapeXml(name)+'</metadata><metadata name="Description">Generado por Taller3D</metadata>');
 // Generated geometries are in local coordinates; place them at the center of the A2L bed.
 let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity,minZ=Infinity;
 for(const v of Array.from(xml.getElementsByTagNameNS(core,'vertex'))){
  const x=Number(v.getAttribute('x')),y=Number(v.getAttribute('y')),z=Number(v.getAttribute('z'));
  minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);minZ=Math.min(minZ,z);
 }
 if(!items[0].hasAttribute('transform')&&[minX,maxX,minY,maxY,minZ].every(Number.isFinite)){
  const dx=165-(minX+maxX)/2,dy=160-(minY+maxY)/2;
  model=model.replace(/<item\b([^>]*?)\s*\/>/,'<item$1 transform="1 0 0 0 1 0 0 0 1 '+[dx,dy,-minZ].map(v=>Math.round(v*1000)/1000).join(' ')+'" printable="1"/>');
 }
 const meta=(key:string,value:string|number)=>'<metadata key="'+key+'" value="'+escapeXml(String(value))+'"/>';
 const settings=header+'<config><object id="'+rootId+'">'+meta('name',name)+meta('extruder',parts[0].slot)+parts.map(p=>'<part id="'+p.id+'" subtype="normal_part">'+meta('name',p.name)+meta('extruder',p.slot)+'</part>').join('')+'</object><plate>'+meta('plater_id',1)+meta('plater_name','')+meta('locked','false')+'<model_instance>'+meta('object_id',rootId)+meta('instance_id',0)+'</model_instance></plate></config>';
 const project=JSON.stringify({version:'02.09.02.65',printer_settings_id:'Bambu Lab A2L 0.4 nozzle',printer_model:'Bambu Lab A2L',printer_variant:'0.4',nozzle_diameter:['0.4'],printable_area:['0x0','330x0','330x320','0x320'],printable_height:'325',print_settings_id:'0.20mm Standard @BBL A2L',filament_colour:palette,filament_settings_id:palette.map(()=> 'Bambu PLA Basic @BBL A2L 0.4 nozzle'),filament_type:palette.map(()=> 'PLA'),filament_ids:palette.map(()=> 'GFA00')});
 const contentTypes=new TextDecoder().decode(files.get('[Content_Types].xml')!).replace('</Types>','<Default Extension="config" ContentType="application/octet-stream"/></Types>');
 return zipMulti([{name:'[Content_Types].xml',data:contentTypes},{name:'_rels/.rels',data:files.get('_rels/.rels')!},{name:'3D/3dmodel.model',data:model},{name:'Metadata/model_settings.config',data:settings},{name:'Metadata/project_settings.config',data:project}]);
}
