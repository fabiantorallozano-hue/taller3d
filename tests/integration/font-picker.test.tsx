// @vitest-environment jsdom
import {afterEach,describe,it,expect} from 'vitest';
import {cleanup,fireEvent,render,screen} from '@testing-library/react';
import {FontPicker} from '../../src/features/models/components/FontPicker';
import {createModel} from '../../src/features/models/services/catalog';
import {useState} from 'react';
afterEach(()=>cleanup());
function Harness({id='vicky'}:{id?:'vicky'|'matricula'|'disco'}){
 const [model,setModel]=useState(()=>createModel(id));
 return <><textarea aria-label="Cambiar nombre" value={model.t} onChange={e=>setModel(m=>({...m,t:e.target.value}))}/><FontPicker model={model} customFonts={['Mi Fuente']} onChange={font=>setModel(m=>({...m,font}))}/><output data-testid="font">{model.font}</output></>;
}
describe('visual font picker',()=>{
 it('shows a live example and selects a font from the gallery',()=>{
  render(<Harness/>);
  expect(screen.queryByRole('combobox')).toBeNull();
  expect(screen.queryByText('Vista previa de la fuente elegida')).toBeNull();
  expect(screen.getAllByRole('button')).toHaveLength(14);
  expect(screen.getByRole('button',{name:/Pacifico/}).querySelector('.font-option-example')?.getAttribute('style')).toContain('Pacifico');
  const button=screen.getByRole('button',{name:/Orbitron/});
  fireEvent.click(button);
  expect(screen.getByTestId('font').textContent).toBe('Orbitron');
  expect(button.getAttribute('aria-pressed')).toBe('true');
  expect(screen.getByRole('button',{name:/Original 3MF/}).querySelector('.font-option-example')?.getAttribute('style')).toContain('Pacifico');
  expect(button.querySelector('.font-option-example')?.getAttribute('style')).toContain('Orbitron');
  fireEvent.change(screen.getByRole('textbox',{name:'Cambiar nombre'}),{target:{value:'María\nPedro'}});
  expect(screen.getAllByText('María',{selector:'.font-option-example'})).toHaveLength(14);
 });
 it('filters gallery and selects custom fonts',()=>{
  render(<Harness id="disco"/>);
  fireEvent.change(screen.getByRole('searchbox',{name:'Buscar tipografía'}),{target:{value:'mi fuente'}});
  fireEvent.click(screen.getByRole('button',{name:/Mi Fuente/}));
  expect(screen.getByTestId('font').textContent).toBe('Mi Fuente');
  expect(screen.getByRole('button',{name:'Mi Fuente'}).getAttribute('aria-pressed')).toBe('true');
 });
 it('previews the original 3MF style using the same fallback as geometry',()=>{
  render(<Harness id="matricula"/>);
  expect(screen.getByRole('button',{name:'Original 3MF'}).querySelector('.font-option-example')?.getAttribute('style')).toContain('Rubik');
 });
});
