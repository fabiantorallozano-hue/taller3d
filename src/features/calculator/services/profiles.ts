import {load,save} from '../../../shared/services/storage';
import {profileKeys,type Profiles,type PrintProfile} from '../types';
import {positive} from '../../../shared/services/format';
export function parseProfiles(input:unknown):Profiles{
 if(!input||typeof input!=='object'||Array.isArray(input))throw new Error('Perfil no válido');
 const out:Profiles=Object.create(null);
 for(const [name,value] of Object.entries(input)){
  if(!name.trim()||!value||typeof value!=='object'||Array.isArray(value))throw new Error('Perfil no válido');
  const p=value as Record<string,unknown>,profile={iva:p.iva===true} as PrintProfile;
  for(const key of profileKeys){const v=p[key];profile[key]=String(positive(typeof v==='number'||typeof v==='string'?v:0));}
  out[name]=profile;
 }
 return out;
}
export function loadProfiles(){try{return parseProfiles(load<unknown>('t3d-perfiles',{}))}catch{return {} as Profiles}}
export function saveProfiles(p:Profiles){return save('t3d-perfiles',p)}
