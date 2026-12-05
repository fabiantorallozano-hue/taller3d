import type {Tab} from '../types';
const tabs: {id:Tab;label:string}[]=[{id:'modelos',label:'Modelos personalizados'},{id:'calculadora',label:'Calculadora de precio'},{id:'factura',label:'Factura'}];
export function Nav({active,onChange}:{active:Tab;onChange:(tab:Tab)=>void}){
 return <nav role="tablist" aria-label="Apartados">{tabs.map(t=><button key={t.id} role="tab" id={'t-'+t.id} aria-controls={t.id} aria-selected={active===t.id} onClick={()=>onChange(t.id)}>{t.label}</button>)}</nav>;
}