import {useRef,useState} from 'react';
import {Fieldset} from '../../../shared/components/Fieldset';
import {Button} from '../../../shared/components/Button';
import {download} from '../../../shared/services/download';
import {loadProfiles,parseProfiles,saveProfiles} from '../services/profiles';
import type {PrintProfile,ProfileKey} from '../types';
const fields: [ProfileKey,string,string][]=[['filamento','Filamento (€/kg)','0.5'],['watios','Consumo impresora (W)','5'],['kwh','Precio de la luz (€/kWh)','0.01'],['desgaste','Desgaste máquina (€/h)','0.05'],['tarifa','Tu hora de trabajo (€/h)','0.5'],['margen','Margen de beneficio (%)','1'],['fallo','Piezas fallidas (%)','1']];
export function ProfileEditor({profile,onChange}:{profile:PrintProfile;onChange:(p:PrintProfile)=>void}){
 const [profiles,setProfiles]=useState(loadProfiles),[selected,setSelected]=useState(''),[name,setName]=useState(''),[note,setNote]=useState('Un perfil guarda estos ajustes en este navegador. Con Exportar e Importar los llevas a otro dispositivo.'); const file=useRef<HTMLInputElement>(null);
 function select(n:string){setSelected(n);if(profiles[n]){onChange({...profiles[n]});setName(n)}}
 function store(){const n=name.trim();if(!n){setNote('Escribe un nombre para el perfil.');return}const next={...profiles,[n]:profile};setProfiles(next);setSelected(n);setNote(saveProfiles(next)?'Perfil «'+n+'» guardado.':'No se pudo guardar en este navegador.');}
 function remove(){if(!selected)return;const next={...profiles};delete next[selected];setProfiles(next);saveProfiles(next);setNote('Perfil «'+selected+'» eliminado.');setSelected('')}
 async function importFile(f?:File){if(!f)return;try{const data=parseProfiles(JSON.parse(await f.text()));const next={...profiles,...data};setProfiles(next);saveProfiles(next);setSelected('');setNote(Object.keys(data).length+' perfiles importados.')}catch{setNote('El archivo no es válido.')}if(file.current)file.current.value=''}
 return <Fieldset title="Perfil de impresión"><div className="prof">
 <label>Perfil guardado<select id="perfiles" value={selected} onChange={e=>select(e.target.value)}><option value="">Sin perfil (valores actuales)</option>{Object.keys(profiles).map(n=><option key={n}>{n}</option>)}</select></label>
 <label>Nombre para guardar<input id="pnombre" value={name} onChange={e=>setName(e.target.value)} placeholder="Ej.: PLA con Ender 3"/></label>
 <Button id="pguardar" variant="primary" onClick={store}>Guardar perfil</Button><Button id="pborrar" variant="danger" onClick={remove}>Eliminar</Button>
 <Button id="pexp" onClick={()=>{download('perfiles-taller3d.json',new Blob([JSON.stringify(profiles,null,2)],{type:'application/json'}));setNote('Archivo descargado. Guárdalo para usarlo en otro dispositivo.')}}>Exportar</Button>
 <Button id="pimp" onClick={()=>file.current?.click()}>Importar</Button><input id="pfile" ref={file} type="file" accept=".json,application/json" hidden onChange={e=>void importFile(e.target.files?.[0])}/>
 </div><div className="fields">{fields.map(([key,label,step])=><label key={key}>{label}<input type="number" id={key} min="0" step={step} value={profile[key]} onChange={e=>onChange({...profile,[key]:e.target.value})}/></label>)}</div>
 <label className="check" style={{marginTop:12}}><input type="checkbox" id="iva" checked={profile.iva} onChange={e=>onChange({...profile,iva:e.target.checked})}/> Añadir IVA (21 %)</label><p className="note" role="status">{note}</p></Fieldset>;
}