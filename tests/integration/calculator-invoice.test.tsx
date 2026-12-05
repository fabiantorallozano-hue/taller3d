// @vitest-environment jsdom
import {afterEach,beforeEach,describe,it,expect} from 'vitest';
import {render,screen,within,cleanup,fireEvent,waitFor} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../../src/App';
import {eur} from '../../src/shared/services/format';
import {calculate,defaultPiece,defaultProfile} from '../../src/features/calculator/services/pricing';
beforeEach(()=>{localStorage.clear();history.replaceState(null,'','/#calculadora')});
afterEach(()=>cleanup());
const calc=()=>screen.getByRole('tabpanel',{name:'Calculadora de precio'});
const inv=()=>screen.getByRole('tabpanel',{name:'Factura'});
describe('calculator and invoice connected through App',()=>{
 it('updates price and sends pre-tax unit price and quantity to invoice',async()=>{
  const user=userEvent.setup();render(<App/>);
  fireEvent.change(within(calc()).getByLabelText('Nombre de la pieza'),{target:{value:'Soporte'}});
  fireEvent.change(within(calc()).getByLabelText('Peso (g)'),{target:{value:'200'}});
  fireEvent.change(within(calc()).getByLabelText('Unidades'),{target:{value:'3'}});
  await user.click(within(calc()).getByRole('checkbox',{name:/IVA/}));
  const r=calculate({...defaultProfile,iva:true},{...defaultPiece,peso:'200',uds:'3'});
  expect(document.querySelector('#precio')?.textContent).toBe(eur(r.unidad));
  await user.click(screen.getByRole('button',{name:'Ver factura'}));
  expect((within(inv()).getByLabelText('Descripción') as HTMLInputElement).value).toBe('Soporte');
  expect((within(inv()).getByLabelText('Cantidad') as HTMLInputElement).value).toBe('3');
  expect(document.querySelector('#doc .big')?.textContent).toContain(eur(r.total));
 });
 it('keeps a manually edited invoice line when calculator changes',async()=>{
  const user=userEvent.setup();render(<App/>);await user.click(screen.getByRole('button',{name:'Ver factura'}));
  fireEvent.change(within(inv()).getByLabelText('Descripción'),{target:{value:'Manual'}});
  await user.click(screen.getByRole('tab',{name:'Calculadora de precio'}));fireEvent.change(within(calc()).getByLabelText('Peso (g)'),{target:{value:'500'}});
  await user.click(screen.getByRole('button',{name:'Ver factura'}));expect((within(inv()).getByLabelText('Descripción') as HTMLInputElement).value).toBe('Manual');
 });
 it('saves, restores and removes a printing profile',async()=>{
  const user=userEvent.setup();const first=render(<App/>);
  fireEvent.change(within(calc()).getByLabelText('Nombre para guardar'),{target:{value:'PLA 25'}});
  fireEvent.change(within(calc()).getByLabelText('Filamento (€/kg)'),{target:{value:'25'}});
  await user.click(screen.getByRole('button',{name:'Guardar perfil'}));expect(JSON.parse(localStorage.getItem('t3d-perfiles')!)['PLA 25'].filamento).toBe('25');
  first.unmount();render(<App/>);await user.selectOptions(within(calc()).getByLabelText('Perfil guardado'),'PLA 25');
  expect((within(calc()).getByLabelText('Filamento (€/kg)') as HTMLInputElement).value).toBe('25');await user.click(screen.getByRole('button',{name:'Eliminar'}));expect(JSON.parse(localStorage.getItem('t3d-perfiles')!)).toEqual({});
 });
 it('adds invoice lines, increments number and preserves issuer on remount',async()=>{
  const user=userEvent.setup();const first=render(<App/>);await user.click(screen.getByRole('button',{name:'Ver factura'}));
  fireEvent.change(within(inv()).getByLabelText('Nombre comercial (opcional)'),{target:{value:'Taller test'}});
  fireEvent.change(within(inv()).getByLabelText('Nombre del cliente (opcional)'),{target:{value:'Ana'}});
  await user.click(screen.getByRole('button',{name:'Añadir línea'}));expect(within(inv()).getAllByLabelText('Descripción')).toHaveLength(2);
  await user.click(screen.getByRole('button',{name:'Nueva factura'}));expect((within(inv()).getByLabelText('Número') as HTMLInputElement).value).toBe('2026-002');expect(within(inv()).getAllByLabelText('Descripción')).toHaveLength(1);
  first.unmount();render(<App/>);await waitFor(()=>expect((within(inv()).getByLabelText('Nombre comercial (opcional)') as HTMLInputElement).value).toBe('Taller test'));expect((within(inv()).getByLabelText('Nombre del cliente (opcional)') as HTMLInputElement).value).toBe('');
 });
});
