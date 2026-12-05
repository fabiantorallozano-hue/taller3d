import {describe,it,expect} from 'vitest';
import {ALL,PARAMS,TAGS} from '../../src/features/models/services/registry.js';
import {createModel,isModelId,lines,fileName,parameterValue,printerBed,recommendations,sourceFont} from '../../src/features/models/services/catalog';
import {modelIds} from '../../src/features/models/types';
describe('model catalog contracts',()=>{
 it('keeps the registered models and types aligned',()=>{expect(ALL).toEqual([...modelIds]);expect(new Set(ALL).size).toBe(6)});
 it.each(ALL)('creates complete defaults for %s',id=>{const m=createModel(id);expect(m.id).toBe(id);expect(m.forma).toBe(id);expect(m.t.length).toBeGreaterThan(0);expect(m.cl).toMatch(/^#[0-9a-f]{6}$/i);expect(m.cb).toMatch(/^#[0-9a-f]{6}$/i);for(const p of PARAMS[id]??[])expect(typeof parameterValue(m,p.k)).toBe(typeof p.d)});
 it('rejects unknown and deleted model ids',()=>{expect(isModelId('vicky')).toBe(true);expect(isModelId('chibi')).toBe(false);expect(isModelId(null)).toBe(false)});
 it('normalizes incompatible persisted parameter types',()=>{const m=createModel('matricula',{base:'bad' as unknown as number,banda:false});expect(m.base).toBe(2.4);expect(m.banda).toBe(false)});
 it('retains explicit false and numeric settings',()=>{const m=createModel('vicky',{lado:false,agj:6});expect(parameterValue(m,'lado')).toBe(false);expect(parameterValue(m,'agj')).toBe(6)});
 it('trims and splits multiline names',()=>expect(lines(createModel('vicky',{t:' Ana \n\n María \r\n Ñ '}))).toEqual(['Ana','María','Ñ']));
 it('limits names to forty pieces and supplies an empty fallback',()=>{expect(lines(createModel('vicky',{t:Array(42).fill('A').join('\n')}))).toHaveLength(40);expect(lines(createModel('vicky',{t:'  '}))).toEqual(['Nombre'])});
 it('creates portable download names with accents and batch suffix',()=>expect(fileName(createModel('vicky',{t:'María Ñ\nPedro'}))).toBe('vicky-maria-n-x2.3mf'));
 it('keeps the reference font fallback per model',()=>{expect(sourceFont(createModel('vicky'))).toBe('Pacifico');expect(sourceFont(createModel('matricula'))).toBe('Rubik');expect(sourceFont(createModel('vicky',{font:'Arial'}))).toBe('Arial')});
 it('returns a valid printer bed or the default',()=>{expect(printerBed(1)).toEqual([180,180,180]);expect(printerBed(999)).toEqual(printerBed(0))});
 it('ranks recommendations by shared tags and excludes the current model',()=>{const r=recommendations('vicky');expect(r).toHaveLength(5);expect(r.every(x=>x.id!=='vicky')).toBe(true);expect(r.map(x=>x.common.length)).toEqual(r.map(x=>x.common.length).sort((a,b)=>b-a));expect(r.find(x=>x.id==='matricula')?.common).toContain('Llaveros');expect(r.every(x=>x.common.every(t=>TAGS.vicky.includes(t)))).toBe(true)});
});
