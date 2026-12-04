import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { AppSobDemanda, Raiz } from './app/Raiz';
import './theme/fonts';
import './theme/tokens.css';
import './app/base.css';

const raiz = document.getElementById('root');
if (!raiz) throw new Error('Elemento #root não encontrado.');

createRoot(raiz).render(
  <StrictMode>
    <BrowserRouter>
      <Raiz app={<AppSobDemanda />} />
    </BrowserRouter>
  </StrictMode>,
);
