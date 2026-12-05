// @vitest-environment jsdom
import {afterEach,it,expect} from 'vitest';
import {render,screen,cleanup,fireEvent} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {useState} from 'react';
import {ModelSettings} from '../../src/features/models/components/ModelSettings';
import {createModel} from '../../src/features/models/services/catalog';
afterEach(cleanup);
function Harness(){const [model,set]=useState(createModel('qrcode'));return <><ModelSettings model={model} onChange={p=>set(m=>createModel('qrcode',{...m,...p}))}/><output data-testid="qr-model">{JSON.stringify(model)}</output></>}
it('displays the dedicated sidebar and updates QR settings without name/font controls',async()=>{
 const user=userEvent.setup();render(<Harness/>);expect(screen.queryByLabelText('Fuente',{exact:true})).toBeNull();
 const field=screen.getByLabelText('Enlace o texto');fireEvent.change(field,{target:{value:'María Ñ'}});
 await user.selectOptions(screen.getByLabelText('Corrección de errores'),'H');
 fireEvent.change(screen.getByLabelText(/Tamaño de la placa/),{target:{value:'80'}});
 expect(JSON.parse(screen.getByTestId('qr-model').textContent!)).toMatchObject({t:'María Ñ',qrCorrection:'H',qrSize:80});
 expect(document.querySelector('#qr-info')?.textContent).toContain('mm por módulo');
 await user.clear(field);expect(document.querySelector('#qr-info')?.textContent).toContain('Introduce un enlace o texto');
});
