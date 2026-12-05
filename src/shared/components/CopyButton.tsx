import {useEffect,useRef,useState} from 'react';
import {Button} from './Button';
export function CopyButton({text,label,id}:{text:string;label:string;id?:string}){
  const [message,setMessage]=useState(label);const timer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
  useEffect(()=>()=>clearTimeout(timer.current),[]);
  async function copy(){try{await navigator.clipboard.writeText(text);setMessage('Copiado');}catch{setMessage('No se pudo copiar');}clearTimeout(timer.current);timer.current=setTimeout(()=>setMessage(label),1600);}
  return <Button id={id} onClick={copy}>{message}</Button>;
}