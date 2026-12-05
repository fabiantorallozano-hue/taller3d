import {useMemo} from 'react';
import type {ModelConfig} from '../types';
import {qrSettings,qrError,QR_MAX_BYTES} from '../services/qr';
import {Fieldset} from '../../../shared/components/Fieldset';
import {ModelParameters} from './ModelParameters';
export function QrSettings({model,onChange}:{model:ModelConfig;onChange:(p:Partial<ModelConfig>)=>void}){
 const result=useMemo(()=>{try{return {data:qrSettings(model),error:''}}catch(e){return {data:null,error:qrError(e)}}},[model]);
 const bytes=new TextEncoder().encode(model.t).length;
 return <>
  <Fieldset title="Contenido del código QR"><label>Enlace o texto<textarea id="qr-content" rows={4} value={model.t} onChange={e=>onChange({t:e.target.value})} placeholder="https://ejemplo.com" spellCheck={false}/></label>
  <p className="note">{bytes} / {QR_MAX_BYTES} bytes UTF-8. El texto se guarda en tu navegador; no introduzcas contraseñas ni datos privados.</p>
  <label>Corrección de errores<select id="qr-correction" value={model.qrCorrection??'M'} onChange={e=>onChange({qrCorrection:e.target.value as ModelConfig['qrCorrection']})}><option value="L">L · 7 %</option><option value="M">M · 15 %</option><option value="Q">Q · 25 %</option><option value="H">H · 30 %</option></select></label>
  <p className="note">Una corrección más alta aumenta la densidad del código. El margen libre es siempre de cuatro módulos.</p>
  </Fieldset>
  <ModelParameters model={model} onChange={onChange}/>
  <Fieldset title="Relieve"><label>Altura del código: {model.rel} mm<input id="m-rel" type="range" min=".4" max="3" step=".2" value={model.rel} onChange={e=>onChange({rel:+e.target.value})}/></label></Fieldset>
  <Fieldset title="Colores"><div className="fields"><label>Base<input type="color" id="m-cb" value={model.cb} onChange={e=>onChange({cb:e.target.value})}/></label><label>Código QR<input type="color" id="m-cl" value={model.cl} onChange={e=>onChange({cl:e.target.value})}/></label></div><p className="note">Usa un código oscuro sobre una base clara para facilitar la lectura.</p></Fieldset>
  <p className="note" role="status" id="qr-info">{result.data?`${result.data.modules.size} × ${result.data.modules.size} módulos · ${result.data.pitch.toFixed(2).replace('.',',')} mm por módulo.${result.data.pitch<.8?' Aumenta el tamaño antes de descargar.':''}`:result.error}</p>
 </>;
}
