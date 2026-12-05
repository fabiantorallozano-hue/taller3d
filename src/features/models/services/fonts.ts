import {FONTS} from './registry.js';
export async function registerFont(file:File,custom:string[]){
 if(!/\.(ttf|otf|woff2?)$/i.test(file.name))throw new Error('Formato no compatible');
 const base=file.name.replace(/\.[^.]+$/,'').replace(/[^\w -]/g,'').trim()||'Fuente';let name=base,n=2;
 while([...FONTS,...custom].includes(name))name=base+' '+n++;
 const font=await new FontFace(name,await file.arrayBuffer()).load();document.fonts.add(font);return name;
}