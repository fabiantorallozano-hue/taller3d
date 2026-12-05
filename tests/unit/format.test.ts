import {describe,it,expect} from 'vitest';import {positive,eur,dateLabel,today} from '../../src/shared/services/format';
describe('shared formatting',()=>{
 it.each([['4.5',4.5],['0',0],['-3',0],['NaN',0],[Infinity,0]])('normalizes %s', (v,n)=>expect(positive(v)).toBe(n));
 it('uses Spanish currency and date formatting',()=>{expect(eur(2.5)).toContain('2,50');expect(eur(2.5)).toContain('€');expect(dateLabel('2026-12-05')).toBe('5/12/2026');expect(dateLabel('')).toBe('');expect(today()).toMatch(/^\d{4}-\d{2}-\d{2}$/)});
});
