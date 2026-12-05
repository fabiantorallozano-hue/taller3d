export interface InvoiceDetails {'e-nom':string;'c-nom':string;'f-num':string;'f-iva':string}
export interface InvoiceLine {id:number;d:string;q:number;p:number;auto?:boolean}
export interface InvoiceTotals {base:number;iva:number;tot:number}