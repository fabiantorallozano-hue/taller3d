import {ShapeUtils,Vector2} from 'three';
export function triangulate(outline,holes){const vec=p=>p.map(([x,y])=>new Vector2(x,y));return ShapeUtils.triangulateShape(vec(outline),holes.map(vec));}
