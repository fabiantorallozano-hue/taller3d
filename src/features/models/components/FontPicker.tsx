import {useState} from 'react';
import type {ModelConfig} from '../types';
import {FONTS} from '../services/registry';
import {lines,sourceFont} from '../services/catalog';

interface FontPickerProps {
 model:ModelConfig;
 customFonts:string[];
 onChange:(font:string)=>void;
}

function previewText(model:ModelConfig):string {
 return lines(model)[0].slice(0,32);
}

export function FontPicker({model,customFonts,onChange}:FontPickerProps){
 const original=model.forma==='vicky'||model.forma==='matricula';
 const fonts=Array.from(new Set([...(original?['Original 3MF','Arial']:[]),...FONTS,...customFonts,model.font]));
 const [filter,setFilter]=useState('');
 const preview=previewText(model);
 const visible=fonts.filter(font=>font.toLocaleLowerCase().includes(filter.trim().toLocaleLowerCase()));
 const originalFont=sourceFont({...model,font:'Original 3MF'});
 return <div className="font-picker" aria-label="Selección visual de fuentes">
  <div id="font-gallery" className="font-gallery-panel">
   <label htmlFor="m-font-search" className="font-search-label">Buscar tipografía</label>
   <input id="m-font-search" type="search" value={filter} onChange={e=>setFilter(e.target.value)} placeholder="Buscar por nombre…" />
   <div className="font-gallery" role="group" aria-label="Tipos de letra disponibles">
    {visible.map(font=>{
     const isSelected=model.font===font;
     const rendered=font==='Original 3MF'?originalFont:font;
     return <button type="button" key={font} className="font-option" aria-pressed={isSelected} onClick={()=>onChange(font)} title={font} aria-label={font}>
      <span className="font-option-name">{font}</span>
      <span className="font-option-example" style={{fontFamily:`"${rendered.replaceAll('"','')}",sans-serif`}}>{preview}</span>
      {isSelected&&<span className="font-option-selected">✓ Seleccionada</span>}
     </button>
    })}
   </div>
   {visible.length===0&&<p className="note">No hay fuentes que coincidan con la búsqueda.</p>}
   <p className="note">Compara todas las tipografías antes de elegir. Cada tarjeta muestra el primer nombre escrito; Original 3MF muestra una aproximación de la letra al editar.</p>
  </div>
 </div>;
}
