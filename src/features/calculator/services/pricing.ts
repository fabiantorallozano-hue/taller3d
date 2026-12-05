import {positive,eur} from '../../../shared/services/format.ts';
import type {PrintProfile,Piece,PriceResult} from '../types.ts';
export const defaultProfile:PrintProfile={filamento:'20',watios:'150',kwh:'0.15',desgaste:'0.30',tarifa:'12',margen:'40',fallo:'5',iva:false};
export const defaultPiece:Piece={pieza:'',peso:'100',horas:'5',minutos:'10',extras:'0',uds:'1'};
export function calculate(p:PrintProfile,x:Piece):PriceResult{
 const material=positive(x.peso)/1000*positive(p.filamento),luz=positive(p.watios)/1000*positive(x.horas)*positive(p.kwh),maquina=positive(x.horas)*positive(p.desgaste),trabajo=positive(x.minutos)/60*positive(p.tarifa),extras=positive(x.extras);
 const base=material+luz+maquina+trabajo+extras,fallos=base*positive(p.fallo)/100,coste=base+fallos,beneficio=coste*positive(p.margen)/100,sinIva=coste+beneficio,iva=p.iva?sinIva*.21:0,unidad=sinIva+iva,uds=Math.max(1,Math.round(positive(x.uds)));
 return {material,luz,maquina,trabajo,extras,fallos,coste,beneficio,sinIva,iva,unidad,uds,total:unidad*uds};
}
export function priceSummary(r:PriceResult){return 'Precio por unidad: '+eur(r.unidad)+' (coste '+eur(r.coste)+', beneficio '+eur(r.beneficio)+(r.iva>0?', IVA '+eur(r.iva):'')+')'+(r.uds>1?'. Total de '+r.uds+' unidades: '+eur(r.total):'')}
