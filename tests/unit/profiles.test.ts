import {describe,it,expect} from 'vitest';import {parseProfiles} from '../../src/features/calculator/services/profiles';import {defaultProfile} from '../../src/features/calculator/services/pricing';
describe('profile validation',()=>{
 it('normalizes imported numeric values and preserves VAT',()=>{const result=parseProfiles({PLA:{...defaultProfile,filamento:24,iva:true,fallo:-1}});expect(result.PLA.filamento).toBe('24');expect(result.PLA.fallo).toBe('0');expect(result.PLA.iva).toBe(true)});
 it.each([null,[],1,{PLA:null},{' ':{}},{PLA:[]}])('rejects invalid input %#',input=>expect(()=>parseProfiles(input)).toThrow());
 it('does not modify the object prototype for a reserved profile name',()=>{const result=parseProfiles(JSON.parse('{"__proto__":{"filamento":25}}'));expect(Object.getPrototypeOf(result)).toBeNull();expect(result['__proto__'].filamento).toBe('25');expect(({} as Record<string,unknown>).filamento).toBeUndefined()});
});
