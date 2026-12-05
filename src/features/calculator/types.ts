export const profileKeys=['filamento','watios','kwh','desgaste','tarifa','margen','fallo'] as const;
export type ProfileKey=typeof profileKeys[number];
export type PrintProfile=Record<ProfileKey,string>&{iva:boolean};
export type Profiles=Record<string,PrintProfile>;
export interface Piece {pieza:string;peso:string;horas:string;minutos:string;extras:string;uds:string}
export interface PriceResult {material:number;luz:number;maquina:number;trabajo:number;extras:number;fallos:number;coste:number;beneficio:number;sinIva:number;iva:number;unidad:number;uds:number;total:number}
