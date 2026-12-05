import {describe,it,expect} from 'vitest';
import {calculate,defaultProfile,defaultPiece,priceSummary} from '../../src/features/calculator/services/pricing';
describe('pricing',()=>{
 it('preserves the original default calculation',()=>{const r=calculate(defaultProfile,defaultPiece);expect(r.coste).toBeCloseTo(5.893125,8);expect(r.unidad).toBeCloseTo(8.250375,8)});
 it('calculates each direct cost independently',()=>{const r=calculate(defaultProfile,defaultPiece);expect(r.material).toBe(2);expect(r.luz).toBeCloseTo(.1125);expect(r.maquina).toBe(1.5);expect(r.trabajo).toBe(2);expect(r.extras).toBe(0)});
 it('adds failures before profit and applies VAT last',()=>{const r=calculate({...defaultProfile,iva:true},{...defaultPiece,extras:'10'});expect(r.fallos).toBeCloseTo(15.6125*.05);expect(r.beneficio).toBeCloseTo(r.coste*.4);expect(r.iva).toBeCloseTo(r.sinIva*.21)});
 it('multiplies by the rounded quantity',()=>{const r=calculate(defaultProfile,{...defaultPiece,uds:'2.7'});expect(r.uds).toBe(3);expect(r.total).toBeCloseTo(r.unidad*3)});
 it.each(['0','-1','','NaN','Infinity'])('normalizes invalid amounts and quantities (%s)',value=>{const r=calculate(defaultProfile,{...defaultPiece,peso:value,uds:value});expect(r.material).toBe(0);expect(r.uds).toBe(1);expect(Number.isFinite(r.total)).toBe(true)});
 it('does not charge VAT when disabled',()=>{const r=calculate(defaultProfile,defaultPiece);expect(r.iva).toBe(0);expect(r.unidad).toBe(r.sinIva)});
 it('builds a summary with VAT and multiple units',()=>{const r=calculate({...defaultProfile,iva:true},{...defaultPiece,uds:'3'});expect(priceSummary(r)).toMatch(/IVA.*Total de 3 unidades/);expect(priceSummary(calculate(defaultProfile,defaultPiece))).not.toContain('IVA')});
});
