import { QueryClient } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { criarMockClient, fixtureVisaoGeral } from '../api/mockClient';
import type { ApiClient } from '../api/client';
import { App } from '../app/App';
import { Providers } from '../app/Providers';
import type { AuthClient } from '../auth/authClient';
import { criarAuthFake } from '../auth/authFake';
import type { VisaoGeralPayload } from '../contracts/visaoGeral';
// As telas da empresa vêm sob demanda no app (app/telas.ts). Carregadas aqui antes, para o primeiro
// teste de cada arquivo não depender do tempo de preparar os módulos (passava de 1 s do findBy).
import '../screens/paineis/PainelTela';
import '../screens/visao-geral/VisaoGeralTela';

/**
 * Renderiza o app inteiro numa rota, com o cliente mock sem atraso (ou o `apiClient` dado)
 * e, por padrão, com sessão aberta. Para testar o login, passe `criarAuthFake()` (sem sessão).
 */
export function renderizarApp(
  rota: string,
  payload: VisaoGeralPayload = fixtureVisaoGeral,
  apiClient: ApiClient = criarMockClient({ atrasoMs: 0, payload }),
  authClient: AuthClient = criarAuthFake({ logado: true }),
) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const tela = render(
    <MemoryRouter initialEntries={[rota]}>
      <Providers apiClient={apiClient} authClient={authClient} queryClient={queryClient}>
        <App />
      </Providers>
    </MemoryRouter>,
  );
  return { ...tela, queryClient };
}

/**
 * Abre o app numa rota com o mock sem atraso (ou o `api` dado) e a sessão aberta, já com o userEvent:
 * o começo de quase todo teste de tela.
 */
export function abrirTela(rota: string, api: ApiClient = criarMockClient({ atrasoMs: 0 })) {
  return { api, user: userEvent.setup(), ...renderizarApp(rota, undefined, api) };
}

/** O cartão do painel pelo título. */
export const cartao = (nome: string | RegExp) => screen.getByRole('article', { name: nome });

/** Os nomes das telas no menu, na ordem. */
export const nomesDoMenu = () =>
  within(screen.getByRole('navigation', { name: 'Painéis' }))
    .getAllByRole('link')
    .map((a) => a.textContent);
