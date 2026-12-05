import {crc32} from 'node:zlib';
import assert from 'node:assert/strict';
// The app's serializer emits stored (uncompressed) ZIP records. Validate the
// local records, CRCs, directory offsets and EOCD; reject unsupported methods.
export function readStoredZip(bytes:Uint8Array){
 const b=Buffer.from(bytes),entries=new Map<string,Buffer>(),offsets=new Map<string,number>();let i=0;
 while(i+30<=b.length&&b.readUInt32LE(i)===0x04034b50){
  assert.equal(b.readUInt16LE(i+8),0,'stored ZIP method');
  const crc=b.readUInt32LE(i+14),size=b.readUInt32LE(i+18),nl=b.readUInt16LE(i+26),xl=b.readUInt16LE(i+28);
  assert.equal(size,b.readUInt32LE(i+22));const start=i+30+nl+xl;
  assert.ok(start+size<=b.length,'entry bounds');
  const name=b.subarray(i+30,i+30+nl).toString('utf8'),data=b.subarray(start,start+size);
  assert.ok(!entries.has(name),'unique filename');assert.equal(crc32(data),crc,'entry CRC32');entries.set(name,data);offsets.set(name,i);i=start+size;
 }
 const cdStart=i;let count=0;
 while(i+46<=b.length&&b.readUInt32LE(i)===0x02014b50){
  const nl=b.readUInt16LE(i+28),xl=b.readUInt16LE(i+30),cl=b.readUInt16LE(i+32),name=b.subarray(i+46,i+46+nl).toString('utf8');
  assert.equal(b.readUInt32LE(i+42),offsets.get(name),'central directory offset');assert.equal(b.readUInt32LE(i+16),crc32(entries.get(name)!),'central CRC32');count++;i+=46+nl+xl+cl;
 }
 assert.equal(b.readUInt32LE(i),0x06054b50);assert.equal(count,entries.size);assert.equal(b.readUInt16LE(i+10),count);assert.equal(b.readUInt32LE(i+12),i-cdStart);assert.equal(b.readUInt32LE(i+16),cdStart);
 assert.equal(i+22+b.readUInt16LE(i+20),b.length,'end of archive');
 return entries;
}
