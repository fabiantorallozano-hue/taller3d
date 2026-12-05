import {describe,it,expect} from 'vitest';
import {nextNumber,totals,invoiceText,initialDetails} from '../../src/features/invoice/services/invoice';
describe('invoice services',()=>{
 it.each([['2026-009','2026-010'],['F-099-A','F-100-A'],['001','002'],['SIN-NUMERO','SIN-NUMERO']])('increments %s without losing padding or suffix', (input,expected)=>expect(nextNumber(input)).toBe(expected));
 it('computes a multi-line invoice without rounding intermediate values',()=>{expect(totals([{id:1,d:'A',q:2,p:10},{id:2,d:'B',q:1,p:5}],'21')).toEqual({base:25,iva:5.25,tot:30.25})});
 it('handles an empty invoice',()=>expect(totals([],'21')).toEqual({base:0,iva:0,tot:0}));
 it('ignores a negative tax rate',()=>expect(totals([{id:1,d:'A',q:2,p:10}],'-1')).toEqual({base:20,iva:0,tot:20}));
 it('formats the copyable document with customer and totals',()=>{const text=invoiceText({...initialDetails,'c-nom':'María'},'2026-12-05',[{id:1,d:'Llavero',q:2,p:10}]);expect(text).toContain('Cliente: María');expect(text).toContain('Llavero x2');expect(text).toContain('24,20')});
});
