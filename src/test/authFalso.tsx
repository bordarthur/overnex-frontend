import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import type { ReactNode } from 'react';
import { vi } from 'vitest';
import { useAuth, type Auth } from '../auth/auth';
import type { AuthClient } from '../auth/authClient';
import { AuthProvider } from '../auth/AuthProvider';
import type { SessaoAuth } from '../contracts/auth';

// O AuthProvider sozinho, com um cliente de autenticação falso, para os testes de sessão e de inatividade.

/** Uma sessão da Ana, que vence daqui a `validaPorMs` (contado na hora em que é criada). */
export const sessaoFalsa = ({
  token = 't1',
  validaPorMs = 60 * 60_000,
  inatividadeSegundos = 4 * 3600,
}: { token?: string; validaPorMs?: number; inatividadeSegundos?: number } = {}): SessaoAuth => ({
  accessToken: token,
  expiraEm: new Date(Date.now() + validaPorMs).toISOString(),
  usuario: { nome: 'Ana', email: 'ana@cliente.com.br' },
  inatividadeSegundos,
});

/** O que cada rota devolve; cada chamada cria a sessão de novo (o vencimento conta da chamada). */
interface Respostas {
  renovar: () => SessaoAuth | null;
  entrar?: () => SessaoAuth;
  definirSenha?: () => SessaoAuth;
}

/** Cliente de autenticação falso, com cada rota num `vi.fn` para conferir e trocar a resposta. */
export function clienteAuthFalso({
  renovar,
  entrar = () => sessaoFalsa({ token: 'entrou' }),
  definirSenha = () => sessaoFalsa({ token: 'definiu' }),
}: Respostas) {
  return {
    entrar: vi.fn<AuthClient['entrar']>(async () => entrar()),
    renovar: vi.fn<AuthClient['renovar']>(async () => renovar()),
    sair: vi.fn<AuthClient['sair']>(async () => {}),
    esqueciSenha: vi.fn<AuthClient['esqueciSenha']>(async () => {}),
    definirSenha: vi.fn<AuthClient['definirSenha']>(async () => definirSenha()),
  } satisfies AuthClient;
}

/**
 * Monta o AuthProvider com o cliente dado e um espião que mostra o estado na tela (`extra`: o que mais
 * vai dentro, como o aviso de inatividade). O cache começa com uma sessão, para ver se sair o apaga.
 */
export function montarAuth(client: AuthClient, extra?: ReactNode) {
  const queryClient = new QueryClient();
  queryClient.setQueryData(['sessao'], { qualquer: true });
  const ref: { atual: Auth | null } = { atual: null };
  function Espiao() {
    ref.atual = useAuth();
    return <p>{ref.atual.estado}</p>;
  }
  render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider client={client}>
        <Espiao />
        {extra}
      </AuthProvider>
    </QueryClientProvider>,
  );
  return { auth: () => ref.atual!, queryClient };
}
