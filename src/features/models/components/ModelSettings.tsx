import {StandSettings} from './StandSettings';
import {QrSettings} from './QrSettings';
import {useState} from 'react';import type {ModelConfig} from '../types';import {UI} from '../services/registry.js';import {parameterValue} from '../services/catalog';import {registerFont} from '../services/fonts';import {Fieldset} from '../../../shared/components/Fieldset';import {ModelParameters} from './ModelParameters';import {FontPicker} from './FontPicker';
function TextModelSettings({model,onChange}:{model:ModelConfig;onChange:(p:Partial<ModelConfig>)=>void}){
 const u=UI[model.forma],mat=model.forma==='matricula',vicky=model.forma==='vicky',exact=mat||vicky||model.forma==='maria';
 const [custom,setCustom]=useState<string[]>([]),[message,setMessage]=useState('Las fuentes que añadas duran hasta que cierres la página.');
 async function upload(f?:File){if(!f)return;try{const name=await registerFont(f,custom);setCustom(a=>[...a,name]);onChange({font:name});setMessage('Fuente «'+name+'» añadida. Dura hasta que cierres la página.')}catch{setMessage('No se pudo leer esa fuente. Prueba .ttf, .otf, .woff o .woff2.')}}
 const color=(key:'cl'|'cb'|'cx'|'ce',label:string,fallback:string)=><label key={key}>{label}<input type="color" id={'m-'+key} value={model[key]??fallback} onChange={e=>onChange({[key]:e.target.value})}/></label>;
 return <><Fieldset title="Nombre" id="f-nom"><label>{u.nomT||'Nombres (uno por línea)'}<textarea id="m-text" rows={4} style={{minHeight:90}} value={model.t} placeholder={u.ph||'Vicky\nPedro\nMarta'} onChange={e=>onChange({t:e.target.value})}/></label><p className="note">Pulsa Intro para añadir otra línea: se crea una pieza por cada línea y todas se colocan juntas en la misma cama.</p></Fieldset>
 <ModelParameters model={model} onChange={onChange}/>
 <Fieldset title="Letra y relieve" id="f-letra"><FontPicker model={model} customFonts={custom} onChange={font=>onChange({font})}/><label style={{marginTop:10}}>Añadir tu fuente (.ttf, .otf, .woff, .woff2)<input id="m-file" type="file" accept=".ttf,.otf,.woff,.woff2" onChange={e=>{void upload(e.target.files?.[0]);e.target.value=''}}/></label><p className="note" role="status">{message}</p>
 {u.n75&&<p className="note" style={{marginTop:12}}>Todas las piezas miden 75 mm. El tamaño de la letra se ajusta al nombre.</p>}
 {u.gr&&<label style={{marginTop:12}}>Grosor de las letras: {model.gr}<input id="m-gr" type="range" min="0" max="8" step=".5" value={model.gr} onChange={e=>onChange({gr:+e.target.value})}/></label>}
 <label style={{marginTop:12}}>Relieve (altura 3D): {model.rel} mm<input id="m-rel" type="range" min={exact?.4:0} max={8} step={exact?.1:.5} value={model.rel} onChange={e=>onChange({rel:+e.target.value})}/></label></Fieldset>
 <Fieldset title="Colores" id="f-colores"><div className="fields">{color('cl',u.cl,'#ffffff')}{color('cb',u.cb,'#1f2a44')}{u.cx&&(mat?parameterValue(model,'banda'):model.forma==='bola'?parameterValue(model,'lazo'):true)?color('cx',u.cx,'#f2c230'):null}{mat&&parameterValue(model,'banda')?color('ce','Estrellas europeas','#ffcc00'):null}</div></Fieldset></>
}
export function ModelSettings(props:{model:ModelConfig;onChange:(p:Partial<ModelConfig>)=>void}){return props.model.forma==='standmando'?<StandSettings {...props}/>:props.model.forma==='qrcode'?<QrSettings {...props}/>:<TextModelSettings {...props}/>}
