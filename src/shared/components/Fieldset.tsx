import type {ReactNode} from 'react';
export function Fieldset({title,children,id}:{title:string;children:ReactNode;id?:string}){return <fieldset id={id}><legend>{title}</legend>{children}</fieldset>}