export function download(name: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href=url; a.download=name; document.body.append(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),4000);
}
export function download3mf(name:string, bytes: Uint8Array) {
  download(name,new Blob([new Uint8Array(bytes)],{type:'application/vnd.ms-package.3dmanufacturing-3dmodel+xml'}));
}