import { lazy, Suspense, type ReactNode } from 'react';
import { Route, Routes } from 'react-router';
import Landing from '../screens/site/Landing';

// A Landing vem no arquivo de entrada, para "/" desenhar sem esperar outra ida ao servidor; o app
// (AppSobDemanda) e a Privacidade, que pouca gente abre, ficam em arquivos à parte.
const Privacidade = lazy(() => import('../screens/site/Privacidade'));
const AppComProviders = lazy(() => import('./AppComProviders'));

/** O app com os Providers, baixado só quando se abre uma rota dele: quem só visita o site não o baixa. */
export function AppSobDemanda() {
  return (
    <Suspense fallback={null}>
      <AppComProviders />
    </Suspense>
  );
}

/**
 * O que abre em cada endereço do domínio:
 * - "/" e "/privacidade": o site institucional, fora dos Providers do app, sem sessão e sem chamada à
 *   API (quem só visita o site não acorda a API);
 * - o resto: o app (`app`, que já vem com os Providers), que entra por "/inicio" depois do login.
 */
export function Raiz({ app }: { app: ReactNode }) {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route
        path="/privacidade"
        element={
          <Suspense fallback={null}>
            <Privacidade />
          </Suspense>
        }
      />
      <Route path="*" element={app} />
    </Routes>
  );
}
