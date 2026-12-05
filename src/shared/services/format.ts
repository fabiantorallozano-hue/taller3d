export const eur = (amount: number) => new Intl.NumberFormat('es-ES', {style:'currency',currency:'EUR'}).format(amount);
export const positive = (value: string | number) => {const n = Number.parseFloat(String(value)); return Number.isFinite(n) && n > 0 ? n : 0;};
export const today = () => { const d = new Date(); return [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-'); };
export const dateLabel = (value: string) => value ? new Date(value+'T00:00:00').toLocaleDateString('es-ES') : '';