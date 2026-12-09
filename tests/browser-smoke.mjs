import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createServer} from 'node:http';
import {mkdtemp,readFile,rm,stat,readdir,mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {resolve,join,extname,sep} from 'node:path';

const dist=resolve('dist'),root=await mkdtemp(join(tmpdir(),'taller3d-smoke-')),downloads=join(root,'downloads');
await mkdir(downloads);
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.3mf':'application/octet-stream'};
const server=createServer(async(req,res)=>{
 try{
  const path=new URL(req.url,'http://localhost').pathname;
  if(!path.startsWith('/taller3d/')){res.writeHead(404).end();return}
  const rel=decodeURIComponent(path.slice('/taller3d/'.length))||'index.html',file=resolve(dist,rel);
  if(!file.startsWith(dist+sep))throw Error('path');
  const bytes=await readFile(file);res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream'});res.end(bytes);
 }catch{res.writeHead(404).end()}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+'/taller3d/';
const exe=process.env.CHROME_PATH||'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const noWebGL=process.env.NO_WEBGL==='1'||process.argv.includes('--no-webgl');
const chrome=spawn(exe,[...(noWebGL?['--disable-webgl']:[]),'--headless=new','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-extensions','--disable-background-networking','--no-first-run','--no-default-browser-check','--remote-debugging-port=0','--user-data-dir='+join(root,'profile'),'about:blank'],{stdio:'ignore'});
let chromeError;chrome.on('error',e=>chromeError=e);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function wait(fn,label,ms=20000){const stop=Date.now()+ms;while(Date.now()<stop){if(chromeError)throw chromeError;const result=await fn();if(result)return result;await sleep(100)}throw Error('Timeout: '+label)}
let ws;const pending=new Map(),errors=[];let seq=0;
function send(method,params={}){return new Promise((resolve,reject)=>{const id=++seq;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params}))})}
async function evaluate(expression){const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true,userGesture:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value}
const check=async(expr,label)=>assert.ok(await evaluate(expr),label);
async function input(id,value){await evaluate(`(()=>{const el=document.getElementById(${JSON.stringify(id)});const proto=el instanceof HTMLTextAreaElement?HTMLTextAreaElement.prototype:el instanceof HTMLSelectElement?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,'value').set.call(el,${JSON.stringify(String(value))});el.dispatchEvent(new Event(el instanceof HTMLSelectElement?'change':'input',{bubbles:true}));return true})()`)}
const click=id=>evaluate(`document.getElementById(${JSON.stringify(id)}).click();true`);
async function navigate(url,ready){await send('Page.navigate',{url});await wait(()=>evaluate(ready).catch(()=>false),'page '+url)}
const visible=id=>`!!document.getElementById('${id}')&&!document.getElementById('${id}').hidden`;
function readStoredZip(bytes){
 const files=new Map();let i=0;
 while(i+30<=bytes.length&&bytes.readUInt32LE(i)===0x04034b50){const method=bytes.readUInt16LE(i+8),size=bytes.readUInt32LE(i+18),nl=bytes.readUInt16LE(i+26),xl=bytes.readUInt16LE(i+28);assert.equal(method,0);const name=bytes.subarray(i+30,i+30+nl).toString('utf8'),start=i+30+nl+xl;files.set(name,bytes.subarray(start,start+size));i=start+size}
 return files;
}
async function exportModel(prefix){await click('d-3mf');const name=await wait(async()=>{const entries=await readdir(downloads);return entries.find(n=>n.startsWith(prefix)&&n.endsWith('.3mf'))},'download '+prefix,30000);
 const b=await readFile(join(downloads,name)),z=readStoredZip(b);assert.ok(z.has('3D/3dmodel.model')&&z.has('[Content_Types].xml')&&z.has('_rels/.rels'));assert.ok(z.has('Metadata/model_settings.config')&&z.has('Metadata/project_settings.config'));const xml=z.get('3D/3dmodel.model').toString('utf8');assert.ok(xml.includes('<mesh>')&&xml.includes('<basematerials'));assert.ok(!/NaN|Infinity|undefined/.test(xml));console.log('Download:',name,b.length,'bytes');return xml;
}
try{
 const port=await wait(async()=>{try{return Number((await readFile(join(root,'profile','DevToolsActivePort'),'utf8')).split('\n')[0])}catch{return false}},'Chrome port');
 const pages=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
 ws=new WebSocket(pages.find(t=>t.type==='page').webSocketDebuggerUrl);
 await new Promise((r,j)=>{ws.addEventListener('open',r,{once:true});ws.addEventListener('error',j,{once:true})});
 ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);pending.delete(m.id);if(m.error)p?.reject(Error(m.error.message));else p?.resolve(m.result)}else if(m.method==='Runtime.exceptionThrown'){errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text)}});
 await send('Page.enable');await send('Runtime.enable');await send('Network.enable');
 await send('Network.setBlockedURLs',{urls:['https://fonts.googleapis.com/*','https://fonts.gstatic.com/*']});
 await send('Page.setDownloadBehavior',{behavior:'allow',downloadPath:downloads});
 await navigate(base+'#calculadora',"!!document.querySelector('#precio')&&!document.querySelector('#calculadora').hidden");
 await check("!document.querySelector('#m-out')",'3D feature is deferred on direct calculator route');
 await click('t-modelos');await wait(()=>evaluate("document.querySelectorAll('#m-out .model').length===7"),'catalog on demand');
 await wait(()=>evaluate("document.querySelectorAll('#m-out .model img,#m-out .model .stage').length===7"),'seven thumbnails');
 await check("Array.from(document.querySelectorAll('#m-chips button')).map(x=>x.textContent).join(',')==='Todos,Navidad,Llaveros,Utilidades'",'categories');
 await evaluate("Array.from(document.querySelectorAll('#m-chips button')).find(x=>x.textContent==='Llaveros').click()");
 await wait(()=>evaluate("document.querySelectorAll('#m-out .model').length===2"),'keyring filter');
 await evaluate("Array.from(document.querySelectorAll('#m-chips button')).find(x=>x.textContent==='Navidad').click()");
 await wait(()=>evaluate("document.querySelectorAll('#m-out .model').length===4"),'Christmas filter');
 await click('t-calculadora');await wait(()=>evaluate(visible('calculadora')),'calculator');
 await check("document.getElementById('precio').textContent.includes('8,25')",'default price');
 await input('pieza','Prueba 3D');await input('peso',200);await input('uds',3);await click('iva');
 await wait(()=>evaluate("document.getElementById('precio').textContent.includes('13,54')"),'price calculation');
 await input('pnombre','Smoke PLA');await click('pguardar');await check("JSON.parse(localStorage.getItem('t3d-perfiles'))['Smoke PLA'].iva===true",'saved profile');
 await click('afactura');await wait(()=>evaluate(visible('factura')),'invoice');
 await check("document.getElementById('doc').textContent.includes('Prueba 3D')&&document.getElementById('doc').textContent.includes('40,62')",'invoice linked total');
 await click('addlinea');await wait(()=>evaluate("document.querySelectorAll('#lineas .line').length===2"),'add line');
 await click('nueva');await check("document.getElementById('f-num').value==='2026-002'",'new invoice');
 console.log('Catalog, filters, calculator, profiles and invoice: OK');
 for(const id of ['disco','copo','bola','bolalazo','matricula','vicky']){
  await navigate(base+'?m='+id,"document.querySelector('#d-title')&&new URLSearchParams(location.search).get('m')==="+JSON.stringify(id));
  await wait(()=>evaluate("!!document.querySelector('#v-measure')&&!document.querySelector('#v-loading')"),'editor '+id);
  await check(noWebGL?"!!document.querySelector('#d-view .stage')":"!!document.querySelector('#d-view canvas')",'viewer '+id);
  await check("document.querySelector('#d-info').textContent.includes('mm')",'dimensions '+id);
  console.log(id,await evaluate("document.querySelector('#v-measure').textContent"));
  if(!noWebGL&&['disco','copo','bola','bolalazo'].includes(id))await exportModel(({disco:'adorno-navideno-',copo:'copo-nieve-',bola:'bola-calada-',bolalazo:'bola-lazo-'})[id]);
  if(id==='matricula'){
   await check("document.querySelector('#v-measure').textContent.includes('88')",'exact plate width');
   await input('m-pais','P');await wait(()=>evaluate("!document.querySelector('#v-loading')"),'country preview');
   const xml=await exportModel('matricula-');assert.ok(xml.includes('Codigo pais'));
   await click('d-reset-matricula');await wait(()=>evaluate("document.querySelector('#m-pais').value==='E'"),'plate reset');
  }
  if(id==='vicky'){
   await check("document.querySelector('#v-measure').textContent.includes('44,1')",'exact keyring width');
   await check("document.querySelector('#d-original').getAttribute('href').endsWith('llavero-vicky.3mf')",'reference link');
   assert.ok((await fetch(base+'llavero-vicky.3mf')).ok);
   await evaluate("document.querySelector('.font-option[title=Arial]').click()");await input('m-text','María Ñ');
   await wait(()=>evaluate("!document.querySelector('#v-loading')&&document.querySelector('#d-title').textContent.includes('María Ñ')"),'custom name');
   await exportModel('llavero-relieve-maria-n');
   await evaluate(`(()=>{const el=document.querySelector('#d-view');for(let i=0;i<20;i++)el.dispatchEvent(new WheelEvent('wheel',{deltaY:-180,bubbles:true,cancelable:true}));return true})()`);
   await check("document.querySelector('#d-view')._v.z==="+(noWebGL?2.5:7),'max zoom');
   await click('d-pan');
   await check(`(()=>{const el=document.querySelector('#d-view'),v=el._v,b=[v.rx,v.rz,v.tx,v.ty,v.th];const send=(type,x,y,buttons)=>el.dispatchEvent(new PointerEvent(type,{pointerId:42,clientX:x,clientY:y,button:type==='pointermove'?-1:0,buttons,pointerType:'mouse',bubbles:true,cancelable:true}));send('pointerdown',100,100,1);send('pointermove',160,130,1);send('pointerup',160,130,0);return v.rx===b[0]&&v.rz===b[1]&&(v.tx!==b[2]||v.ty!==b[3]||v.th!==b[4])})()`,'pan does not rotate');
   await click('d-cen');await check("document.querySelector('#d-view')._v.z===1",'recenter');
   await navigate(base+'?m=vicky',"document.querySelector('#m-text')?.value==='María Ñ'");await click('d-reset-matricula');
   await wait(()=>evaluate("document.querySelector('#m-text').value==='Vicky'"),'restore');
  }
 }
 assert.deepEqual(errors,[],'uncaught browser errors');
 console.log('Browser smoke test passed: production deployment subpath, six '+(noWebGL?'CSS fallback':'WebGL')+' editors, downloads and max-zoom movement.');
}finally{
 ws?.close();chrome.kill();server.close();await sleep(300);
 try{await rm(root,{recursive:true,force:true,maxRetries:3,retryDelay:200})}catch{}
}
