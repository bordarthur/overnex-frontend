import { App } from './App';
import { Providers } from './Providers';

/**
 * O app inteiro (telas, gráficos, sessão, TanStack Query), num arquivo à parte que o site institucional
 * não baixa: `main.tsx` o carrega com `lazy` só fora de "/" e "/privacidade".
 */
export default function AppComProviders() {
  return (
    <Providers>
      <App />
    </Providers>
  );
}
