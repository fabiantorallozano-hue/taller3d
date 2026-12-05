import type {Bed,GeometryEngine,ViewerEngine} from '../types';
export function hasWebGL():boolean;
export function createViewerEngine(bed:Bed,geometry:GeometryEngine,webgl?:boolean):ViewerEngine;