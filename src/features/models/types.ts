export const modelIds=['disco','copo','bola','bolalazo','matricula','vicky','qrcode','standmando','maria'] as const;
export type ModelId=typeof modelIds[number];
export type Category='Todos'|'Navidad'|'Llaveros'|'Utilidades';
export type ParamKey='esc'|'base'|'banda'|'pais'|'borde'|'agj'|'lado'|'dec'|'ndec'|'tdec'|'lazo'|'qrSize';
export interface ModelConfig {
 figure?:import('./services/stand-figures').StandFigure;figureScale?:number;figureColors?:import('./services/stand-figures').FigureColors;
 id:ModelId;forma:ModelId;tipo?:ModelId;t:string;font:string;gr:number;rel:number;cl:string;cb:string;cx?:string;ce?:string;
 esc?:number;base?:number;banda?:boolean;pais?:string;borde?:number;agj?:number;lado?:boolean;dec?:string;ndec?:number;tdec?:number;lazo?:boolean;versionMaria?:number;versionMatricula?:number;qrSize?:number;qrCorrection?:'L'|'M'|'Q'|'H';
}
export interface Parameter {k:ParamKey;t:string;d:string|number|boolean;min?:number;max?:number;st?:number;u?:string;c?:number;txt?:number;sel?:[string,string][]}
export interface ModelUI {nom?:number;font?:number;rel?:number;gr?:number;n75?:number;nomT?:string;ph?:string;cl:string;cb:string;cx?:string}
export type Bed=readonly [number,number,number];
export type Printer=readonly [string,number,number,number];
export type Point3=[number,number,number];
export interface MeshPart {n:string;c:string;tris:Point3[];indexed?:{positions:Float32Array;indices:Uint32Array}}
export interface Layout {w:number;h:number;n:number;cabe:boolean;largos:number}
export interface Geometry {parts:MeshPart[];n:number;largos:number;layout?:Layout}
export interface Dimensions {w:number;h:number;alto:number;cabe:boolean}
export interface GeometryEngine {preview(o:ModelConfig):Promise<Geometry>;export3mf(o:ModelConfig):Promise<Uint8Array>;fallback(host:HTMLElement,o:ModelConfig,full:boolean):Promise<Layout>;adjustFallback(host:HTMLElement):void;lineas(o:ModelConfig):string[]}
export interface ViewerEngine {reset(host:HTMLElement,rx?:number,rz?:number):void;zoom(host:HTMLElement,f:number):void;rotate(host:HTMLElement,dx:number,dy:number):void;pan(host:HTMLElement,dx:number,dy:number):void;show(host:HTMLElement,parts:MeshPart[]):Dimensions;draw(host:HTMLElement):void;thumbnail(parts:MeshPart[]):string;dispose(host:HTMLElement):void}
