import {useEffect,useState} from 'react';
import type {ModelConfig} from '../types';
import {FIGURES,standFigure,figureRegions,regionPath,figurePalette,figureColor,type StandFigure} from '../services/stand-figures';
import {loadStand,spiderPreviewPath,uploadStand} from '../services/stand';
import {Fieldset} from '../../../shared/components/Fieldset';

function FigurePreview({id,model,spider,large=false}:{id:StandFigure;model:ModelConfig;spider:string;large?:boolean}){
 return <svg viewBox="-27 -27 54 54" width={large?200:96} height={large?200:96} aria-hidden="true" className="stand-figure-preview">
 {id==='spiderman'?<path d={spider} fill={figureColor(id,'body',model.figureColors,model.cl)}/>:figureRegions(FIGURES[id].front).map((r,i)=><path key={i} d={regionPath(r)} fill={figureColor(id,r.key,model.figureColors,model.cl)} fillRule="evenodd"/>)}
 </svg>;
}
export function StandSettings({model,onChange}:{model:ModelConfig;onChange:(p:Partial<ModelConfig>)=>void}){
 const selected=standFigure(model.figure),[spider,setSpider]=useState(''),[reference,setReference]=useState<'loading'|'ready'|'missing'>('loading'),[referenceNote,setReferenceNote]=useState('');
 useEffect(()=>{let active=true;loadStand().then(s=>{if(active){setSpider(spiderPreviewPath(s));setReference('ready')}}).catch(()=>{if(active)setReference('missing')});return()=>{active=false}},[]);
 const palette=figurePalette(selected);
 async function importFile(file?:File){if(!file)return;setReferenceNote('Leyendo el 3MF original…');try{const source=await uploadStand(file);setSpider(spiderPreviewPath(source));setReference('ready');setReferenceNote('Referencia cargada en este navegador.');onChange({});}catch{setReferenceNote('Selecciona el archivo original Stand+Base.3mf de Fatto3D, sin modificaciones.')}}
 function changeColor(key:string,value:string){onChange({figureColors:{...model.figureColors,[selected]:{...model.figureColors?.[selected],[key]:value}}})}
 function resetColors(){const next={...model.figureColors};delete next[selected];onChange({figureColors:next,...(selected==='spiderman'?{cl:FIGURES.spiderman.front.color}:{})})}
 return <>{reference!=='ready'&&<Fieldset title="Archivo original del soporte"><p className="note">Por la licencia del diseño de Fatto3D, el soporte no se distribuye con esta web. Carga tu copia original para personalizarlo. Se procesa y guarda solo en este navegador.</p><label>Importar Stand+Base.3mf<input type="file" accept=".3mf" onChange={e=>{void importFile(e.target.files?.[0]);e.target.value=''}}/></label>{referenceNote&&<p role="status" className="note">{referenceNote}</p>}</Fieldset>}<Fieldset title="Figura intercambiable" id="f-figura">
 <div className="stand-featured"><FigurePreview id={selected} model={model} spider={spider} large/><strong>{FIGURES[selected].label}</strong><span className="note">Vista frontal de la geometría y los colores reales</span></div>
 {['Videojuegos','Series y cine'].map(group=><div key={group}><p className="note">{group}</p><div className="stand-gallery" role="group" aria-label={group}>
 {Object.entries(FIGURES).filter(([,f])=>f.group===group).map(([id,f])=><button type="button" className="font-option stand-option" key={id} aria-label={f.label} aria-pressed={selected===id} onClick={()=>onChange({figure:id as StandFigure,t:f.label})}><FigurePreview id={id as StandFigure} model={model} spider={spider}/><span className="font-option-name">{f.label}</span></button>)}</div></div>)}
 <p className="note">Spider-Man conserva su malla original. Las nuevas figuras usan zonas de color independientes, con el mismo conector triangular.</p></Fieldset>
 <Fieldset title="Colores"><div className="fields"><label>Soporte<input id="m-cb" type="color" value={model.cb} onChange={e=>onChange({cb:e.target.value})}/></label>
 {palette.map(p=><label key={p.key}>{p.label}<input id={'figure-color-'+p.key} type="color" value={figureColor(selected,p.key,model.figureColors,model.cl)} onChange={e=>changeColor(p.key,e.target.value)}/></label>)}</div>
 <button type="button" className="btn" onClick={resetColors}>Restaurar colores de la figura</button>
 <p className="note">Cada zona conserva su color al descargar el 3MF. Si dos zonas tienen el mismo color, comparten filamento.</p></Fieldset>
 {selected!=='spiderman'&&<Fieldset title="Medidas de la figura"><label>Escala: {model.figureScale??100}%<input type="range" min="90" max="105" step="5" value={model.figureScale??100} onChange={e=>onChange({figureScale:+e.target.value})}/></label><label>Grosor: {model.rel} mm<input type="range" min="1.6" max="3" step=".2" value={model.rel} onChange={e=>onChange({rel:+e.target.value})}/></label><p className="note">El conector triangular conserva sus dimensiones originales.</p></Fieldset>}
 <p className="note">La vista 3D muestra la cara decorativa hacia arriba. El archivo se coloca boca abajo para imprimir la cara multicolor sobre la cama.</p></>;
}
