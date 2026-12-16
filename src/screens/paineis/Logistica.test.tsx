import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { ApiClient } from '../../api/client';
import { criarMockClient } from '../../api/mockClient';
import { abrirTela, cartao } from '../../test/renderizar';

// A Logística (LOG-01) usa a fixture do mockup M3.2.0 (05-logistica): 8 rotas (2 em vermelho), cada uma
// com as 4 viagens mais recentes, que abrem os pedidos; 7 veículos e o prazo de 12 meses.
const abrir = (rota = '/demo/logistica', api?: ApiClient) => abrirTela(rota, api);

describe('Logística', () => {
  it('abre no grupo Logística, com os filtros da tela e sem o "Período" nem o "Comparar com"', async () => {
    abrir();
    expect(await screen.findByRole('heading', { level: 1, name: 'Logística' })).toBeInTheDocument();
    await screen.findByRole('heading', { level: 2, name: /Prazo de entrega, 12 meses/ });
    for (const k of ['Entregas em 30 dias', 'Entregues no prazo', 'Ocupação da frota'])
      expect(screen.getByText(k)).toBeInTheDocument();
    const barra = screen.getByRole('group', { name: 'Filtros' });
    for (const f of [/Rota/, /Veículo/, /Motorista/, /Cidade/])
      expect(within(barra).getByRole('button', { name: f })).toBeInTheDocument();
    expect(within(barra).queryByRole('button', { name: /Comparar com/ })).toBeNull();
    // não tem mês (o back não aceita `mes`): os 30 dias até a carga
    expect(within(barra).queryByRole('button', { name: /Período/ })).toBeNull();
    const menu = within(screen.getByRole('navigation', { name: 'Painéis' }));
    expect(menu.getByRole('link', { name: 'Logística' })).toBeInTheDocument();
    // o gráfico do prazo, com a legenda que vem no cartão
    const prazo = cartao(/Prazo de entrega/);
    expect(within(prazo).getByRole('img', { name: /Prazo de entrega/ })).toBeInTheDocument();
    for (const n of ['Mesmo dia', 'D+1', 'Depois de D+1', 'Mês parcial'])
      expect(within(prazo).getByText(n)).toBeInTheDocument();
  });

  it('as etapas e a ocupação descrevem cada barra para o leitor de tela', async () => {
    abrir();
    await screen.findByRole('heading', { level: 2, name: /Onde o prazo se perde/ });
    expect(
      within(cartao(/Onde o prazo se perde/)).getByRole('img', {
        name: 'Interior Sul: Separação 1,1, Estrada 0,9; total 2,0 dias',
      }),
    ).toBeInTheDocument();
    const ocupacao = cartao(/Ocupação dos veículos/);
    expect(
      within(ocupacao).getByRole('img', { name: 'VUC 01: 86% da capacidade, 46 viagens' }),
    ).toBeInTheDocument();
    // três faixas: abaixo de 80% e acima de 100% em laranja, 80 a 100% sem cor; nada em vermelho
    expect(within(ocupacao).getByText('53%')).toHaveClass('t-warn');
    expect(within(ocupacao).getByText('86%')).not.toHaveClass('t-warn');
    for (const n of ['abaixo de 80%', '80 a 100%', 'acima de 100%'])
      expect(within(ocupacao).getByText(n)).toBeInTheDocument();
    expect(ocupacao.querySelector('.t-crit, .lo-st-crit')).toBeNull();
  });

  it('a rota abre as viagens, e a viagem abre os pedidos, um por vez em cada nível', async () => {
    const { user } = abrir();
    await screen.findByRole('heading', { level: 2, name: /^Rotas/ });
    const rotas = cartao(/^Rotas/);
    expect(within(rotas).getByRole('status')).toHaveTextContent('8 rotas');
    await user.selectOptions(within(rotas).getByRole('combobox', { name: 'Farol' }), 'critico');
    expect(within(rotas).getByRole('status')).toHaveTextContent('2 rotas');
    await user.selectOptions(within(rotas).getByRole('combobox', { name: 'Farol' }), '');

    const centro = within(rotas).getByRole('button', { name: /^Fortaleza Centro/ });
    await user.click(centro);
    expect(centro).toHaveAttribute('aria-expanded', 'true');
    expect(
      within(rotas).getByRole('heading', { level: 3, name: 'Viagens de Fortaleza Centro' }),
    ).toBeInTheDocument();

    const carga = within(rotas).getByRole('button', { name: /^Carga 7412/ });
    await user.click(carga);
    expect(
      within(rotas).getByRole('heading', { level: 3, name: 'Pedidos da carga 7412' }),
    ).toBeInTheDocument();
    expect(within(rotas).getByText('Lanchonete Bom Jesus')).toBeInTheDocument();

    // outra viagem fecha a primeira; a rota continua aberta
    await user.click(within(rotas).getByRole('button', { name: /^Carga 7411/ }));
    expect(within(rotas).queryByRole('heading', { level: 3, name: 'Pedidos da carga 7412' })).toBeNull();
    expect(
      within(rotas).getByRole('heading', { level: 3, name: 'Pedidos da carga 7411' }),
    ).toBeInTheDocument();

    // fechar a rota fecha tudo embaixo dela
    await user.click(centro);
    expect(within(rotas).queryAllByRole('heading', { level: 3 })).toHaveLength(0);
  });

  it('a chave Rotas / Motoristas de "Onde mais volta" pede a tela de novo, sem o mês', async () => {
    const { api, user } = abrir();
    const consultar = vi.spyOn(api, 'obterPainel');
    await screen.findByRole('heading', { level: 2, name: /Onde mais volta/ });
    await user.click(within(cartao(/Onde mais volta/)).getByRole('button', { name: 'Motoristas' }));
    await waitFor(() =>
      expect(consultar).toHaveBeenLastCalledWith(
        'demo',
        'logistica',
        { devolucao: 'motoristas' },
        expect.anything(),
      ),
    );
    expect(await within(cartao(/Onde mais volta/)).findByText(/Os 5 motoristas/)).toBeInTheDocument();
  });

  // As tabelas da Logística vêm com `limite: 10`: mostram as 10 primeiras e o botão abre o resto. O demo
  // tem menos de 10 linhas; aqui as rotas e "Onde mais volta" ganham cópias para passar do limite.
  it('Rotas e "Onde mais volta" mostram as 10 primeiras, com o botão para ver o resto', async () => {
    const api = criarMockClient({ atrasoMs: 0 });
    const original = api.obterPainel.bind(api);
    vi.spyOn(api, 'obterPainel').mockImplementation(async (...args) => {
      const p = await original(...args);
      const cartoes = p.cartoes.map((c) => {
        if (c.tipo === 'lista' && c.id === 'rotas')
          return { ...c, linhas: [...c.linhas, ...c.linhas.map((l) => ({ ...l, id: `${l.id}-2` }))] };
        if (c.tipo === 'tabela' && c.id === 'quem-devolve')
          return { ...c, linhas: [...c.linhas, ...c.linhas, ...c.linhas] };
        return c;
      });
      return { ...p, cartoes };
    });
    const { user } = abrir('/demo/logistica', api);
    await screen.findByRole('heading', { level: 2, name: /^Rotas/ });
    const rotas = cartao(/^Rotas/);
    // cabeçalho + 10 linhas
    expect(within(rotas).getAllByRole('row')).toHaveLength(11);
    await user.click(within(rotas).getByRole('button', { name: 'Ver todos os 16' }));
    expect(within(rotas).getAllByRole('row')).toHaveLength(17);

    const volta = cartao(/Onde mais volta/);
    expect(within(volta).getAllByRole('row')).toHaveLength(11);
    await user.click(within(volta).getByRole('button', { name: 'Ver todos os 15' }));
    expect(within(volta).getAllByRole('row')).toHaveLength(16);
    await user.click(within(volta).getByRole('button', { name: 'Ver só os 10 primeiros' }));
    expect(within(volta).getAllByRole('row')).toHaveLength(11);
  });

  // Os gráficos de uma barra por rota, veículo ou motivo também cortam nos 10 primeiros (`mostrarPrimeiros`
  // nas etapas, `limite` nos outros), com o "Ver mais"; o demo tem menos de 10, então ganham cópias.
  it('etapas, ocupação e devoluções por motivo mostram os 10 primeiros, com "Ver todos os N" e "Ver só os 10 primeiros"', async () => {
    const api = criarMockClient({ atrasoMs: 0 });
    const original = api.obterPainel.bind(api);
    const dobrar = <T extends { rotulo: string }>(itens: T[], extra: (i: T) => Partial<T> = () => ({})) => [
      ...itens,
      ...itens.map((i) => ({ ...i, rotulo: `${i.rotulo} 2`, ...extra(i) })),
    ];
    vi.spyOn(api, 'obterPainel').mockImplementation(async (...args) => {
      const p = await original(...args);
      const cartoes = p.cartoes.map((c) => {
        if (c.tipo === 'etapas') return { ...c, itens: dobrar(c.itens) };
        if (c.tipo === 'ocupacao') return { ...c, itens: dobrar(c.itens, (i) => ({ id: `${i.id}-2` })) };
        if (c.tipo === 'barras-horizontais') return { ...c, itens: dobrar(dobrar(c.itens)) };
        return c;
      });
      return { ...p, cartoes };
    });
    const { user } = abrir('/demo/logistica', api);
    await screen.findByRole('heading', { level: 2, name: /Onde o prazo se perde/ });

    // 8 rotas dobradas: 16, das quais 10 aparecem
    const etapas = cartao(/Onde o prazo se perde/);
    expect(within(etapas).getAllByRole('img')).toHaveLength(10);
    const mais = within(etapas).getByRole('button', { name: 'Ver todos os 16' });
    expect(mais).toHaveAttribute('aria-expanded', 'false');
    await user.click(mais);
    expect(within(etapas).getAllByRole('img')).toHaveLength(16);
    await user.click(within(etapas).getByRole('button', { name: 'Ver só os 10 primeiros' }));
    expect(within(etapas).getAllByRole('img')).toHaveLength(10);

    // 7 veículos dobrados: 14
    const ocupacao = cartao(/Ocupação dos veículos/);
    expect(within(ocupacao).getAllByRole('img')).toHaveLength(10);
    await user.click(within(ocupacao).getByRole('button', { name: 'Ver todos os 14' }));
    expect(within(ocupacao).getAllByRole('img')).toHaveLength(14);

    // 4 motivos, dobrados duas vezes: 16
    const motivos = cartao(/Devoluções na entrega, por motivo/);
    expect(within(motivos).getAllByRole('listitem')).toHaveLength(10);
    await user.click(within(motivos).getByRole('button', { name: 'Ver todos os 16' }));
    expect(within(motivos).getAllByRole('listitem')).toHaveLength(16);
  });

  it('com até 10 itens, os gráficos mostram tudo e não têm o "Ver mais"', async () => {
    abrir();
    await screen.findByRole('heading', { level: 2, name: /Onde o prazo se perde/ });
    for (const nome of [/Onde o prazo se perde/, /Ocupação dos veículos/, /Devoluções na entrega/])
      expect(within(cartao(nome)).queryByRole('button', { name: /^Ver mais/ })).toBeNull();
  });

  // Fora do demo, sem as tabelas de entregas: 200, sem cartões, KPIs nem filtros, com o `aviso` pronto
  // (o texto do back, 04/12/2026). Antes da primeira carga do cliente, vem sem `aviso`.
  it('sem dado de entregas: o aviso pronto da API ou, sem ele, o estado vazio, sem filtros na barra', async () => {
    const api = criarMockClient({ atrasoMs: 0 });
    const original = api.obterPainel.bind(api);
    const semAviso = vi.spyOn(api, 'obterPainel').mockImplementation(async (...args) => {
      const p = await original(...args);
      return { ...p, filtros: [], destaques: [], kpis: [], apoios: [], cartoes: [], aviso: undefined };
    });
    const { unmount } = abrir('/demo/logistica', api);
    expect(await screen.findByText('Ainda não há dados para este período.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Rota/ })).toBeNull();
    unmount();

    semAviso.mockImplementation(async (...args) => {
      const p = await original(...args);
      return {
        ...p,
        filtros: [],
        destaques: [],
        kpis: [],
        apoios: [],
        cartoes: [],
        aviso: {
          tom: 'info',
          texto: [
            {
              texto:
                'Ainda sem dado de entregas nesta empresa. A Logística aparece quando a carga trouxer as entregas, as rotas e os veículos.',
            },
          ],
        },
      };
    });
    abrir('/demo/logistica', api);
    expect(
      await screen.findByText(
        'Ainda sem dado de entregas nesta empresa. A Logística aparece quando a carga trouxer as entregas, as rotas e os veículos.',
      ),
    ).toBeInTheDocument();
  });
});
