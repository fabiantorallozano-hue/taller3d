import {createRoot} from 'react-dom/client';import App from './App';
import './shared/styles/base.css';import './features/calculator/calculator.css';import './features/invoice/invoice.css';import './features/models/models.css';import './features/models/components/font-picker.css';import './shared/styles/appearance.css';
const root=document.getElementById('root');if(!root)throw new Error('No se encontró el contenedor de la aplicación');createRoot(root).render(<App/>);
