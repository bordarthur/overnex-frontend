import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { ApiClient } from '../../api/client';
import { criarMockClient, fixturesPainel } from '../../api/mockClient';
import type { CartaoLista, PainelPayload } from '../../contracts/painel';
import { abrirTela, cartao, nomesDoMenu, renderizarApp } from '../../test/renderizar';

// A Carteira de clientes (COM-04) usa a fixture do mockup M3.2.0 (01-carteira): 2.180 clientes, 24 na
// lista por segmento (4 Campeões) e 11 sem comprar, cada um com as compras de 12 meses.
const abrir = (rota = '/demo/carteira', api?: ApiClient) => abrirTela(rota, api);
const matriz = () => cartao(/Matriz RFV/);
const porSegmento = () => cartao(/Clientes por segmento/);
const semComprar = () => cartao(/Clientes sem comprar/);
// a primeira célula de cada linha do corpo (o nome do cliente, sem a cidade)
const clientes = (tabela: HTMLElement) =>
  within(tabela)
    .getAllByRole('row')
    .slice(1)
    .map((tr) => tr.querySelector('td, th')?.textContent ?? '');

describe('Carteira de clientes', () => {
  it('abre no grupo Comercial, depois de Clientes, com o aviso e os KPIs da API', async () => {
    abrir();
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Carteira de clientes' }),
    ).toBeInTheDocument();
    await screen.findByRole('heading', { level: 2, name: /Matriz RFV/ });
    expect(screen.getByText(/Análises cliente a cliente/)).toBeInTheDocument();
    for (const k of ['Clientes ativos', 'Valiosos em risco', 'Hibernando ou perdidos'])
      expect(screen.getByText(k)).toBeInTheDocument();
    const menu = nomesDoMenu();
    expect(menu.indexOf('Carteira de clientes')).toBe(menu.indexOf('Clientes') + 1);
    // o gráfico novo de quem entrou e saiu
    expect(
      within(cartao(/Entraram e saíram/)).getByRole('img', { name: /^Entraram e saíram/ }),
    ).toBeInTheDocument();
    // o sinal no canto vem do status do cartão
    expect(within(cartao(/Entraram e saíram/)).getByRole('img', { name: 'Crítico' })).toBeInTheDocument();
    expect(screen.getByText(/saem mais clientes do que entram/)).toBeInTheDocument();
  });

  it('escolher um segmento na matriz filtra a lista, com o chip e o total do segmento', async () => {
    const { user } = abrir();
    await screen.findByRole('heading', { level: 2, name: /Clientes por segmento/ });
    // sem escolha: 10 primeiras de 24 vindas, de 2.180 clientes
    expect(within(porSegmento()).getByRole('status')).toHaveTextContent('Mostrando 24 de 2.180 clientes');
    expect(within(porSegmento()).getAllByRole('row')).toHaveLength(11);

    const campeoes = within(within(matriz()).getByRole('list')).getByRole('button', { name: /^Campeões/ });
    await user.click(campeoes);
    expect(campeoes).toHaveAttribute('aria-pressed', 'true');
    expect(within(porSegmento()).getByRole('status')).toHaveTextContent('Mostrando 4 de 168 clientes');
    expect(within(porSegmento()).getAllByText('Campeões')).toHaveLength(5); // o chip e as 4 linhas
    // o quadro da matriz do mesmo segmento também fica escolhido
    expect(within(matriz()).getAllByRole('button', { name: /^Campeões: / })[0]).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    // o chip tira o filtro
    await user.click(
      within(porSegmento()).getByRole('button', { name: 'Tirar o filtro do segmento Campeões' }),
    );
    expect(campeoes).toHaveAttribute('aria-pressed', 'false');
    expect(within(porSegmento()).getByRole('status')).toHaveTextContent('Mostrando 24 de 2.180 clientes');

    // escolher de novo pela matriz e tirar pelo "Limpar seleção"
    await user.click(campeoes);
    await user.click(within(matriz()).getByRole('button', { name: 'Limpar seleção' }));
    expect(campeoes).toHaveAttribute('aria-pressed', 'false');
  });

  it('a busca e o filtro de vendedor procuram nas linhas que vieram, e a coluna ordena', async () => {
    const { user } = abrir();
    await screen.findByRole('heading', { level: 2, name: /Clientes por segmento/ });
    const lista = porSegmento();
    // a ordem de início é a da API: vendas de 12 meses, do maior para o menor
    expect(clientes(lista)[0]).toBe('Atacadão NordesteFortaleza');
    const vendas = within(lista).getByRole('columnheader', { name: /Vendas 12 meses/ });
    expect(vendas).toHaveAttribute('aria-sort', 'descending');
    await user.click(within(vendas).getByRole('button'));
    expect(vendas).toHaveAttribute('aria-sort', 'ascending');
    expect(clientes(lista)[0]).not.toBe('Atacadão NordesteFortaleza');

    await user.selectOptions(within(lista).getByRole('combobox', { name: 'Vendedor' }), 'Ana');
    expect(within(lista).getByRole('status')).toHaveTextContent('4 clientes');
    await user.type(within(lista).getByRole('searchbox', { name: 'Buscar cliente ou cidade' }), 'vitoria');
    expect(within(lista).getByRole('status')).toHaveTextContent('1 clientes');
    expect(clientes(lista)[0]).toMatch(/^Rede Vitória/);
  });

  it('"Mostrar mais" mostra as linhas que passaram do limite', async () => {
    const { user } = abrir();
    await screen.findByRole('heading', { level: 2, name: /Clientes por segmento/ });
    await user.click(within(porSegmento()).getByRole('button', { name: 'Mostrar mais 14 clientes' }));
    expect(within(porSegmento()).getAllByRole('row')).toHaveLength(25);
    expect(within(porSegmento()).queryByRole('button', { name: /Mostrar mais/ })).toBeNull();
  });

  it('o cliente sem comprar abre as compras de 12 meses na mesma tabela, um por vez', async () => {
    const { user } = abrir();
    await screen.findByRole('heading', { level: 2, name: /Clientes sem comprar/ });
    const aurora = within(semComprar()).getByRole('button', { name: /Mercantil Aurora/ });
    expect(aurora).toHaveAttribute('aria-expanded', 'false');
    await user.click(aurora);
    expect(aurora).toHaveAttribute('aria-expanded', 'true');
    expect(
      within(semComprar()).getByRole('heading', { level: 3, name: 'Mercantil Aurora: compras mês a mês' }),
    );
    expect(within(semComprar()).getByText('Última compra')).toBeInTheDocument();
    expect(within(semComprar()).getByText('41 dias', { selector: 'b' })).toHaveClass('t-crit');
    expect(within(semComprar()).getByText('O gestor liga pessoalmente')).toBeInTheDocument();

    // abrir outro fecha o primeiro
    const outro = within(semComprar()).getByRole('button', { name: /^Rede Bom Preço Sul/ });
    await user.click(outro);
    expect(aurora).toHaveAttribute('aria-expanded', 'false');
    expect(within(semComprar()).queryByText('Mercantil Aurora: compras mês a mês')).toBeNull();
    // e clicar de novo fecha
    await user.click(outro);
    expect(within(semComprar()).queryAllByRole('heading', { level: 3 })).toHaveLength(0);
  });

  it('a chave Safra / Ativos da retenção pede a tela de novo e troca o cartão', async () => {
    const { api, user } = abrir();
    const consultar = vi.spyOn(api, 'obterPainel');
    await screen.findByRole('heading', { level: 2, name: /Retenção dos clientes novos/ });
    const retencao = () => cartao(/Retenção dos clientes novos/);
    expect(within(retencao()).getByRole('table')).toBeInTheDocument();
    await user.click(within(retencao()).getByRole('button', { name: 'Ativos' }));
    await waitFor(() =>
      expect(consultar).toHaveBeenLastCalledWith(
        'demo',
        'carteira',
        { retencao: 'ativos' },
        expect.anything(),
      ),
    );
    // a leitura vem no rodapé, e o status no sinal do canto
    expect(await within(retencao()).findByText(/71% das de abril a junho/)).toBeInTheDocument();
    expect(within(retencao()).getByRole('img', { name: 'Atenção' })).toBeInTheDocument();
    expect(within(retencao()).queryByRole('table')).toBeNull();
  });
});

describe('Carteira de clientes: o que a API manda diferente da fixture (resposta do back de 30/11/2026)', () => {
  it('sem cliente atrasado, sem devoluções, sem custo nas vendas e cliente sem vendedor', async () => {
    const base = fixturesPainel.carteira;
    const porSegmento = base.cartoes.find((c) => c.id === 'clientes-segmento') as CartaoLista;
    const margem = porSegmento.colunas.findIndex((c) => c.rotulo === 'Margem');
    const vendedor = porSegmento.colunas.findIndex((c) => c.rotulo === 'Vendedor');
    const payload: PainelPayload = {
      ...base,
      // KPIs sem regra para pintar vêm sem status
      kpis: base.kpis.map((k) => ({ ...k, status: undefined })),
      cartoes: base.cartoes
        // a PJ não alimenta devoluções: o cartão não vem
        .filter((c) => c.id !== 'devolucoes-cliente')
        .map((c): typeof c => {
          if (c.id === 'sem-comprar') return { ...(c as CartaoLista), linhas: [] };
          if (c.id !== 'clientes-segmento') return c;
          const lista = c as CartaoLista;
          return {
            ...lista,
            linhas: lista.linhas.map((l, i) => ({
              ...l,
              // sem custo nas vendas: a margem vem "—"; o primeiro cliente não tem vendedor
              celulas: l.celulas.map((cel, j) =>
                j === margem || (i === 0 && j === vendedor)
                  ? { valor: '—', tom: 'apagado' as const, ordem: -1 }
                  : cel,
              ),
              chaves: i === 0 ? { segmento: l.chaves!.segmento! } : l.chaves,
            })),
          };
        }),
    };
    renderizarApp(
      '/demo/carteira',
      undefined,
      criarMockClient({ atrasoMs: 0, paineis: { ...fixturesPainel, carteira: payload } }),
    );
    const vazia = await screen.findByRole('article', { name: /Clientes sem comprar/ });
    expect(within(vazia).getByRole('status')).toHaveTextContent('0 clientes');
    expect(within(vazia).getByRole('cell', { name: /Nenhum|Nada/ })).toBeInTheDocument();
    expect(screen.queryByRole('article', { name: /Devoluções por cliente/ })).toBeNull();

    const user = userEvent.setup();
    const lista = screen.getByRole('article', { name: /Clientes por segmento/ });
    expect(within(lista).getAllByText('—').length).toBeGreaterThan(0);
    // o cliente sem vendedor só aparece em "Todos os vendedores"
    await user.selectOptions(within(lista).getByRole('combobox', { name: 'Vendedor' }), 'Ana');
    expect(within(lista).queryByText(/^Atacadão Nordeste/)).toBeNull();
  });
});

describe('Carteira de clientes: o cabeçalho é o das outras tabelas', () => {
  it('nome com número em ordem natural ("Loja 2" antes de "Loja 10"), e a seta só na coluna escolhida', async () => {
    const base = fixturesPainel.carteira;
    const nomes = ['Loja 10', 'Loja 2', 'Loja 1'];
    const payload: PainelPayload = {
      ...base,
      cartoes: base.cartoes.map((c): typeof c => {
        if (c.id !== 'clientes-segmento') return c;
        const lista = c as CartaoLista;
        return {
          ...lista,
          ordenacao: null,
          colunas: lista.colunas.map((col, j) => (j === 0 ? { ...col, ordenavel: true } : col)),
          linhas: lista.linhas.slice(0, 3).map((l, i) => ({
            ...l,
            celulas: l.celulas.map((cel, j) => (j === 0 ? { valor: nomes[i]!, ordem: nomes[i]! } : cel)),
          })),
        };
      }),
    };
    const { user } = abrir(
      '/demo/carteira',
      criarMockClient({ atrasoMs: 0, paineis: { ...fixturesPainel, carteira: payload } }),
    );
    await screen.findByRole('heading', { level: 2, name: /Clientes por segmento/ });
    const lista = porSegmento();
    expect(clientes(lista)).toEqual(nomes);

    const [primeira, ...outras] = within(lista).getAllByRole('columnheader');
    await user.click(within(primeira!).getByRole('button'));
    expect(primeira).toHaveAttribute('aria-sort', 'ascending');
    expect(clientes(lista)).toEqual(['Loja 1', 'Loja 2', 'Loja 10']);
    // a seta do sentido só na escolhida; nas outras, só ao passar o mouse (CSS)
    expect(primeira!.querySelector('.tbl-seta')).toHaveTextContent('↑');
    for (const th of outras) expect(th.querySelector('.tbl-seta')?.textContent ?? '').toBe('');
  });
});
