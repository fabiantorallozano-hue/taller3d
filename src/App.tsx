import {useEffect,useMemo,useState,lazy,Suspense} from 'react';
import {Header,EditorHeader} from './shared/components/Header';import {Footer} from './shared/components/Footer';import type {Tab} from './shared/types';import {CalculatorFeature} from './features/calculator/CalculatorFeature';import {InvoiceFeature} from './features/invoice/InvoiceFeature';import {calculate,defaultProfile,defaultPiece} from './features/calculator/services/pricing';import {isModelId} from './features/models/services/catalog';import {NOMBRES} from './features/models/services/registry.js';
const ModelsFeature=lazy(()=>import('./features/models/ModelsFeature').then(m=>({default:m.ModelsFeature})));
const readTab=():Tab=>{const h=location.hash.slice(1);return h==='calculadora'||h==='factura'?h:'modelos'};
const Loading=()=> <p className="note" role="status">Cargando modelos…</p>;
export default function App(){
 const raw=new URLSearchParams(location.search).get('m'),selected=isModelId(raw)?raw:undefined;
 const [tab,setTab]=useState<Tab>(readTab),[profile,setProfile]=useState(defaultProfile),[piece,setPiece]=useState(defaultPiece);
 const [modelsVisited,setModelsVisited]=useState(tab==='modelos');
 const result=useMemo(()=>calculate(profile,piece),[profile,piece]);
 useEffect(()=>{if(tab==='modelos')setModelsVisited(true)},[tab]);
 useEffect(()=>{const read=()=>setTab(readTab());window.addEventListener('hashchange',read);return()=>window.removeEventListener('hashchange',read)},[]);
 useEffect(()=>{document.body.classList.toggle('ed',!!selected);return()=>document.body.classList.remove('ed')},[selected]);
 function navigate(t:Tab){setTab(t);location.hash=t}
 if(selected)return <><EditorHeader title={NOMBRES[selected]}/><Suspense fallback={<Loading/>}><ModelsFeature selected={selected}/></Suspense><Footer/></>;
 return <><Header active={tab} onChange={navigate}/><main>{(modelsVisited||tab==='modelos')&&<Suspense fallback={tab==='modelos'?<Loading/>:null}><ModelsFeature hidden={tab!=='modelos'}/></Suspense>}<CalculatorFeature hidden={tab!=='calculadora'} profile={profile} piece={piece} result={result} onProfile={setProfile} onPiece={setPiece} onInvoice={()=>navigate('factura')}/><InvoiceFeature hidden={tab!=='factura'} piece={piece} result={result}/></main><Footer/></>;
}