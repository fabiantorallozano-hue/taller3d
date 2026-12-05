// @vitest-environment jsdom
import {beforeEach,describe,it,expect,vi} from 'vitest';
import {load,save} from '../../src/shared/services/storage';
import {loadProfiles,saveProfiles} from '../../src/features/calculator/services/profiles';
import {defaultProfile} from '../../src/features/calculator/services/pricing';
import {loadModels,persistModels,createModel,loadPrinter,savePrinter} from '../../src/features/models/services/catalog';
beforeEach(()=>localStorage.clear());
describe('services + browser storage',()=>{
 it('round-trips profiles using the existing key',()=>{expect(saveProfiles({PLA:defaultProfile})).toBe(true);expect(loadProfiles().PLA).toEqual({...defaultProfile,desgaste:'0.3'});expect(localStorage.getItem('t3d-perfiles')).not.toBeNull()});
 it('recovers from invalid JSON',()=>{localStorage.setItem('t3d-perfiles','{');expect(loadProfiles()).toEqual({});expect(load('absent',42)).toBe(42)});
 it('restores legacy ornament and current custom models',()=>{save('t3d-adorno',{t:'Antiguo'});save('t3d-modelos3',[createModel('vicky',{t:'María Ñ'})]);const models=loadModels();expect(models).toHaveLength(7);expect(models.find(m=>m.id==='disco')?.t).toBe('Antiguo');expect(models.find(m=>m.id==='vicky')?.t).toBe('María Ñ');persistModels(models);expect(loadModels()).toEqual(models)});
 it('resets incompatible plate versions and ignores removed ids',()=>{save('t3d-modelos3',[{forma:'matricula',versionMatricula:1,t:'OLD'},{forma:'chibi',t:'OLD'}]);const models=loadModels();expect(models).toHaveLength(7);expect(models.find(m=>m.id==='matricula')?.t).toBe('1234 BCD')});
 it('persists printer choices and recovers from invalid indices',()=>{savePrinter(2);expect(loadPrinter()).toBe(2);localStorage.setItem('t3d-impresora','999');expect(loadPrinter()).toBe(0)});
 it('survives denied storage reads and writes',()=>{vi.spyOn(Storage.prototype,'getItem').mockImplementation(()=>{throw Error('denied')});vi.spyOn(Storage.prototype,'setItem').mockImplementation(()=>{throw Error('denied')});expect(load('x',7)).toBe(7);expect(save('x',7)).toBe(false)});
});
