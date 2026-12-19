import '@fontsource/bagel-fat-one/latin-400.css';
import '@fontsource/bagel-fat-one/latin-ext-400.css';
import {useEffect,useMemo,useState} from 'react';import type {ModelId,ModelConfig} from './types';import {createModel,loadModels,persistModels,loadPrinter,savePrinter,printerBed} from './services/catalog';import {createRuntime} from './services/model-runtime';import {ModelCatalog} from './components/ModelCatalog';import {ModelEditor} from './components/ModelEditor';
export function ModelsFeature({hidden=false,selected}:{hidden?:boolean;selected?:ModelId}){
 const [models,setModels]=useState(loadModels),[printer,setPrinter]=useState(loadPrinter);
 const runtime=useMemo(()=>createRuntime(printerBed(printer)),[printer]);
 useEffect(()=>{persistModels(models)},[models]);useEffect(()=>{savePrinter(printer)},[printer]);
 if(selected){const model=models.find(m=>m.id===selected)??createModel(selected);function update(p:Partial<ModelConfig>){setModels(ms=>ms.map(m=>m.id===selected?createModel(selected!,{...m,...p}):m))}
 return <ModelEditor model={model} runtime={runtime} printer={printer} onPrinter={setPrinter} onChange={update} onReset={()=>setModels(ms=>ms.map(m=>m.id===selected?createModel(selected):m))}/>;}
 return <ModelCatalog models={models} runtime={runtime} hidden={hidden}/>;
}