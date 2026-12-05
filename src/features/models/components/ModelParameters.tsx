import type {ModelConfig,Parameter} from '../types';import {PARAMS} from '../services/registry.js';import {parameterValue} from '../services/catalog';import {Fieldset} from '../../../shared/components/Fieldset';
function ParameterField({parameter:p,model,onChange}:{parameter:Parameter;model:ModelConfig;onChange:(patch:Partial<ModelConfig>)=>void}){
 const value=parameterValue(model,p.k)??p.d;
 if(p.k==='pais'&&!parameterValue(model,'banda'))return null;
 const update=(v:string|boolean|number)=>onChange({[p.k]:v});
 if(p.c)return <label className="check" style={{marginTop:10}}><input type="checkbox" checked={Boolean(value)} onChange={e=>update(e.target.checked)}/>{p.t}</label>;
 if(p.txt)return <label id={p.k==='pais'?'l-pais':undefined} style={{marginTop:10}}>{p.t}<input id={p.k==='pais'?'m-pais':undefined} type="text" maxLength={3} value={String(value)} placeholder="E" autoComplete="off" spellCheck={false} onChange={e=>update(e.target.value.toUpperCase().replace(/[^A-Z]/g,'').slice(0,3))} onBlur={()=>{if(!value)update('E')}}/></label>;
 if(p.sel)return <label style={{marginTop:10}}>{p.t}<select value={String(value)} onChange={e=>update(e.target.value)}>{p.sel.map(([v,label])=><option key={v} value={v}>{label}</option>)}</select></label>;
 return <label style={{marginTop:10}}>{p.t}: {String(value)} {p.u}<input type="range" min={p.min} max={p.max} step={p.st} value={Number(value)} onChange={e=>update(+e.target.value)}/></label>
}
export function ModelParameters({model,onChange}:{model:ModelConfig;onChange:(patch:Partial<ModelConfig>)=>void}){
 const parameters=PARAMS[model.forma]??[];if(!parameters.length)return null;
 return <Fieldset title="Ajustes del modelo" id="f-par"><div id="par">{parameters.map(p=><ParameterField key={p.k} parameter={p} model={model} onChange={onChange}/>)}</div></Fieldset>;
}