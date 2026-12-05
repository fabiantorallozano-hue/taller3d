import {describe,it,expect} from 'vitest';
import {meshXML,zipMulti} from '../../src/features/models/services/three-mf.js';
import {readStoredZip} from '../helpers/zip';
describe('3MF serialization primitives',()=>{
 it('deduplicates rounded vertices and preserves material indices',()=>{const xml=meshXML([[0,0,0],[1,0,0],[0,1,0],[.0001,0,0],[0,1,0],[0,0,1]],1,2);expect(xml.match(/<vertex /g)).toHaveLength(4);expect(xml.match(/<triangle /g)).toHaveLength(2);expect(xml).toContain('v1="0" v2="2" v3="3" pid="1" p1="2"')});
 it('round-trips UTF-8 filenames and binary content with valid CRCs',()=>{const bytes=zipMulti([{name:'modelo.xml',data:'<nombre>María Ñ</nombre>'},{name:'datos.bin',data:new Uint8Array([0,255,42])}]);const result=readStoredZip(bytes);expect(result.get('modelo.xml')?.toString()).toBe('<nombre>María Ñ</nombre>');expect([...result.get('datos.bin')!]).toEqual([0,255,42])});
 it('writes an empty ZIP with a valid end record',()=>expect(readStoredZip(zipMulti([])).size).toBe(0));
});
