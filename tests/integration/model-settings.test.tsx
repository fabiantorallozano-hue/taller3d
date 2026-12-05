// @vitest-environment jsdom
import {afterEach,describe,it,expect,vi} from 'vitest';
import {useState} from 'react';
import {render,screen,cleanup,fireEvent,waitFor} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {ModelSettings} from '../../src/features/models/components/ModelSettings';
import {DownloadControls} from '../../src/features/models/components/DownloadControls';
import {createModel} from '../../src/features/models/services/catalog';
import type {ModelId} from '../../src/features/models/types';
import type {ModelRuntime} from '../../src/features/models/services/model-runtime';
import * as download from '../../src/shared/services/download';
afterEach(()=>cleanup());
function Harness({id}:{id:ModelId}){const [m,set]=useState(()=>createModel(id));return <><ModelSettings model={m} onChange={p=>set(old=>createModel(id,{...old,...p}))}/><output data-testid="model">{JSON.stringify(m)}</output></>}
describe('model settings and export boundary',()=>{
 it('normalizes the country code and hides band-specific controls',async()=>{const user=userEvent.setup();render(<Harness id="matricula"/>);const input=document.querySelector('#m-pais') as HTMLInputElement;expect(input.value).toBe('E');fireEvent.change(input,{target:{value:'p1t'}});expect(input.value).toBe('PT');await user.click(screen.getByRole('checkbox',{name:/banda/i}));expect(document.querySelector('#m-pais')).toBeNull();expect(document.querySelector('#m-ce')).toBeNull()});
 it('retains accents, font and ring side in the configuration',async()=>{const user=userEvent.setup();render(<Harness id="vicky"/>);fireEvent.change(screen.getByRole('textbox',{name:/Nombres/}),{target:{value:'María Ñ'}});await user.selectOptions(screen.getByLabelText('Fuente',{exact:true}),'Arial');await user.click(screen.getByRole('checkbox',{name:'Anilla a la derecha'}));expect(JSON.parse(screen.getByTestId('model').textContent!)).toMatchObject({t:'María Ñ',font:'Arial',lado:true})});
 it('passes the current model to export and downloads the returned bytes',async()=>{const user=userEvent.setup(),model=createModel('vicky',{t:'María Ñ'}),bytes=new Uint8Array([80,75]);const export3mf=vi.fn().mockResolvedValue(bytes);const spy=vi.spyOn(download,'download3mf').mockImplementation(()=>{});const runtime={geometry:{export3mf}} as unknown as ModelRuntime;render(<DownloadControls model={model} runtime={runtime} onReset={()=>{}}/>);await user.click(screen.getByRole('button',{name:'Descargar .3mf'}));await waitFor(()=>expect(spy).toHaveBeenCalledWith('vicky-maria-n.3mf',bytes));expect(export3mf).toHaveBeenCalledWith(model);expect(screen.getByRole('status').textContent).toContain('descargado')});
 it('reports an oversized model and re-enables download',async()=>{const user=userEvent.setup(),runtime={geometry:{export3mf:vi.fn().mockRejectedValue(new Error('no-cabe'))}} as unknown as ModelRuntime;render(<DownloadControls model={createModel('vicky')} runtime={runtime} onReset={()=>{}}/>);const btn=screen.getByRole('button',{name:'Descargar .3mf'}) as HTMLButtonElement;await user.click(btn);await waitFor(()=>expect(screen.getByRole('status').textContent).toContain('no cabe'));expect(btn.disabled).toBe(false)});
});
