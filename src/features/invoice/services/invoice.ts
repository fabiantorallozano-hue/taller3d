import {positive,eur,today} from '../../../shared/services/format.ts';import type {InvoiceDetails,InvoiceLine,InvoiceTotals} from '../types.ts';
export const initialDetails:InvoiceDetails={'e-nom':'','c-nom':'','f-num':'2026-001','f-iva':'21'};
export function nextNumber(n:string){return n.replace(/(\d+)(\D*)$/,(_,d:string,r:string)=>String(+d+1).padStart(d.length,'0')+r)}
export function totals(lines:InvoiceLine[],rate:string):InvoiceTotals{const base=lines.reduce((s,l)=>s+l.q*l.p,0),iva=base*positive(rate)/100;return {base,iva,tot:base+iva}}
export function invoiceText(details:InvoiceDetails,date:string,lines:InvoiceLine[]){const t=totals(lines,details['f-iva']);return 'Factura '+details['f-num']+' ('+date+')\n'+(details['c-nom']?'Cliente: '+details['c-nom']+'\n':'')+lines.map(l=>l.d+' x'+l.q+' = '+eur(l.q*l.p)).join('\n')+'\nBase '+eur(t.base)+' + IVA '+eur(t.iva)+' = Total '+eur(t.tot)}
export {today};
