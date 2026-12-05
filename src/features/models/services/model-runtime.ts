import {createGeometryEngine} from './geometry-engine.js';import {createViewerEngine,hasWebGL} from './viewer-engine.js';import type {Bed,ModelId,GeometryEngine,ViewerEngine} from '../types';import {createModel} from './catalog';
export interface ModelRuntime {bed:Bed;geometry:GeometryEngine;viewer:ViewerEngine;webgl:boolean;thumbnail:(id:ModelId)=>Promise<string>}
let supported:boolean|undefined;
export function createRuntime(bed:Bed):ModelRuntime{
 const webgl=supported??(supported=hasWebGL()),geometry=createGeometryEngine(bed),viewer=createViewerEngine(bed,geometry,webgl);
 const cache=new Map<ModelId,Promise<string>>();
 function thumbnail(id:ModelId){let cached=cache.get(id);if(!cached){cached=geometry.preview(createModel(id)).then(g=>viewer.thumbnail(g.parts));cache.set(id,cached);cached.catch(()=>cache.delete(id))}return cached}
 return {bed,geometry,viewer,webgl,thumbnail};
}