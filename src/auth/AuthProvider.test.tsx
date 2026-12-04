import { act, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { SessaoAuth } from '../contracts/auth';
import { clienteAuthFalso, montarAuth, sessaoFalsa } from '../test/authFalso';
import type { AuthClient } from './authClient';
import { destinoSeguro } from './destino';

const sessao = (token: string, validaPorMs?: number) => sessaoFalsa({ token, validaPorMs });
// a mesma sessão a cada renovação (o objeto dado)
const clienteFalso = (inicial: SessaoAuth | null) => clienteAuthFalso({ renovar: () => inicial });
const montar = (client: AuthClient) => montarAuth(client);

describe('AuthProvider', () => {
  it('ao abrir, restaura a sessão pelo cookie', async () => {
    const { auth } = montar(clienteFalso(sessao('t1')));
    expect(screen.getByText('verificando')).toBeInTheDocument();
    await screen.findByText('autenticado');
    expect(auth().usuario).toEqual({ nome: 'Ana', email: 'ana@cliente.com.br' });
    await expect(auth().getToken()).resolves.toBe('t1');
  });

  it('sem cookie, fica anônimo e sem token', async () => {
    const { auth } = montar(clienteFalso(null));
    await screen.findByText('anonimo');
    await expect(auth().getToken()).resolves.toBeNull();
  });

  it('token perto de vencer: várias chamadas dividem uma renovação só', async () => {
    const client = clienteFalso(sessao('velho', 10_000));
    const { auth } = montar(client);
    await screen.findByText('autenticado');
    client.renovar.mockResolvedValue(sessao('novo'));
    client.renovar.mockClear();

    const tokens = await act(() => Promise.all([auth().getToken(), auth().getToken(), auth().getToken()]));

    expect(tokens).toEqual(['novo', 'novo', 'novo']);
    expect(client.renovar).toHaveBeenCalledTimes(1);
  });

  it('sair avisa a API com o token, apaga o cache e marca que a pessoa saiu', async () => {
    const client = clienteFalso(sessao('t1'));
    const { auth, queryClient } = montar(client);
    await screen.findByText('autenticado');

    await act(() => auth().sair());

    expect(client.sair).toHaveBeenCalledWith('t1');
    expect(screen.getByText('anonimo')).toBeInTheDocument();
    expect(auth().saiu).toBe(true);
    expect(queryClient.getQueryData(['sessao'])).toBeUndefined();
  });

  it('renovação recusada no meio do uso derruba a sessão', async () => {
    const client = clienteFalso(sessao('t1'));
    const { auth } = montar(client);
    await screen.findByText('autenticado');
    client.renovar.mockResolvedValue(null);

    await expect(act(() => auth().renovarToken())).resolves.toBeNull();
    await waitFor(() => expect(screen.getByText('anonimo')).toBeInTheDocument());
    expect(auth().saiu).toBe(false);
    // O login vai oferecer continuar com a mesma conta.
    expect(auth().sessaoEncerrada).toEqual({ nome: 'Ana', email: 'ana@cliente.com.br' });
  });

  it('sem sessão ao abrir o site não conta como sessão encerrada', async () => {
    const { auth } = montar(clienteFalso(null));
    await screen.findByText('anonimo');
    expect(auth().sessaoEncerrada).toBeNull();
  });
});

describe('destino depois de entrar', () => {
  it.each([
    ['/demo/visao-geral?mes=2026-09', '/demo/visao-geral?mes=2026-09'],
    [null, '/inicio'],
    ['', '/inicio'],
    ['https://exemplo.com', '/inicio'],
    ['//exemplo.com', '/inicio'],
    ['/\\exemplo.com', '/inicio'],
  ])('%s → %s', (voltar, esperado) => {
    expect(destinoSeguro(voltar)).toBe(esperado);
  });
});
