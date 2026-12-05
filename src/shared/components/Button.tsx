import type {ButtonHTMLAttributes} from 'react';
type Props = ButtonHTMLAttributes<HTMLButtonElement> & {variant?:'primary'|'danger'|'default'};
export function Button({variant='default',className='',type='button',...props}:Props){
  return <button type={type} className={['btn',variant==='primary'?'pri':variant==='danger'?'del':'',className].filter(Boolean).join(' ')} {...props}/>;
}