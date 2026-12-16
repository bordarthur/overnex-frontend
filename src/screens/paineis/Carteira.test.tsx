import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ApiErro, type ApiClient } from '../../api/client';
import { criarMockClient, fixturesPainel } from '../../api/mockClient';
import type { CartaoLista, LinhaLista, PainelPayload } from '../../contracts/painel';
import { abrirTela, cartao, nomesDoMenu, renderizarApp } from '../../test/renderizar';

// A Carteira de clientes (COM-04) usa o demo do back (15/12/2026): 2.180 clientes, a lista por segmento
// paginada na API (50 por página; na fixture, a primeira página, com 28 Campeões e 15 da Ana) e 11 sem
// comprar, cada um com as compras de 12 meses.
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

const base = fixturesPainel.carteira;
const listaBase = base.cartoes.find((c) => c.id === 'clientes-segmento') as CartaoLista;
const comLista = (lista: CartaoLista): PainelPayload => ({
  ...base,
  cartoes: base.cartoes.map((c) => (c.id === lista.id ? lista : c)),
});
// a lista como era antes da paginação (o front filtra e ordena o que veio): sem `paginada`, com o
// "Ver todos os N" depois de 10 e o segmento só pela matriz
const naoPaginada = () =>
  criarMockClient({
    atrasoMs: 0,
    paineis: {
      ...fixturesPainel,
      carteira: comLista({
        ...listaBase,
        paginada: null,
        limite: 10,
        filtros: listaBase.filtros!.filter((f) => f.id !== 'segmento'),
      }),
    },
  });
// uma página que a API mandaria: `n` linhas com id próprio
const paginaFalsa = (pagina: number, total: number, n = 2) => ({
  linhas: listaBase.linhas.slice(0, n).map((l): LinhaLista => ({ ...l, id: `${l.id}-p${pagina}` })),
  total,
  pagina,
  porPagina: 50,
});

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

  it('sem paginada: escolher um segmento na matriz filtra a lista, com o chip e o total do segmento', async () => {
    const { user } = abrir('/demo/carteira', naoPaginada());
    await screen.findByRole('heading', { level: 2, name: /Clientes por segmento/ });
    // sem escolha: 10 primeiras de 50 vindas, de 2.180 clientes
    expect(within(porSegmento()).getByRole('status')).toHaveTextContent('Mostrando 50 de 2.180 clientes');
    expect(within(porSegmento()).getAllByRole('row')).toHaveLength(11);

    const campeoes = within(within(matriz()).getByRole('list')).getByRole('button', { name: /^Campeões/ });
    await user.click(campeoes);
    expect(campeoes).toHaveAttribute('aria-pressed', 'true');
    expect(within(porSegmento()).getByRole('status')).toHaveTextContent('Mostrando 28 de 168 clientes');
    expect(within(porSegmento()).getAllByText('Campeões')).toHaveLength(11); // o chip e as 10 linhas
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
    expect(within(porSegmento()).getByRole('status')).toHaveTextContent('Mostrando 50 de 2.180 clientes');

    // escolher de novo pela matriz e tirar pelo "Limpar seleção"
    await user.click(campeoes);
    await user.click(within(matriz()).getByRole('button', { name: 'Limpar seleção' }));
    expect(campeoes).toHaveAttribute('aria-pressed', 'false');
  });

  it('sem paginada: a busca e o filtro de vendedor procuram nas linhas que vieram, e a coluna ordena', async () => {
    const { user } = abrir('/demo/carteira', naoPaginada());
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
    expect(within(lista).getByRole('status')).toHaveTextContent('15 clientes');
    await user.type(within(lista).getByRole('searchbox', { name: 'Buscar cliente ou cidade' }), 'vitoria');
    expect(within(lista).getByRole('status')).toHaveTextContent('1 clientes');
    expect(clientes(lista)[0]).toMatch(/^Rede Vitória/);
  });

  it('sem paginada: "Ver todos os N" mostra as linhas que passaram do limite', async () => {
    const { user } = abrir('/demo/carteira', naoPaginada());
    await screen.findByRole('heading', { level: 2, name: /Clientes por segmento/ });
    await user.click(within(porSegmento()).getByRole('button', { name: 'Ver todos os 50' }));
    expect(within(porSegmento()).getAllByRole('row')).toHaveLength(51);
    expect(within(porSegmento()).queryByRole('button', { name: /Ver todos os/ })).toBeNull();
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

  it('a Curva ABC de clientes segue o padrão da de itens: o peso de cada curva e cada cliente na fila', async () => {
    abrir();
    await screen.findByRole('heading', { level: 2, name: /Curva ABC de clientes/ });
    const abc = cartao(/^Curva ABC de clientes/);
    expect(within(abc).getByText('Quanto cada curva pesa')).toBeInTheDocument();
    expect(within(abc).getByText('Cada cliente, do que mais compra ao que menos compra')).toBeInTheDocument();
    expect(abc.querySelector('text.cl-corte-t')).toHaveTextContent('70%');
    // uma camada de barras por curva, com os 2.180 clientes
    expect(abc.querySelectorAll('path.cl-item')).toHaveLength(3);
    // sem a lista da curva na tela, os quadros não abrem nada e o link que a API manda não aparece
    expect(within(abc).queryByRole('button', { name: /: Curva A$/ })).toBeNull();
    expect(within(abc).queryByText(/Ver os 214 clientes/)).toBeNull();
    expect(within(abc).getByText('9 entraram e 5 saíram em 3 meses')).toBeInTheDocument();
  });
});

describe('Carteira de clientes: o que a API manda diferente da fixture (resposta do back de 30/11/2026)', () => {
  it('sem cliente atrasado, sem devoluções, sem custo nas vendas e cliente sem vendedor', async () => {
    const porSegmento = listaBase;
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
    // o cliente sem vendedor só aparece em "Todos os vendedores" (a página vem do mock, sem ele)
    await user.selectOptions(within(lista).getByRole('combobox', { name: 'Vendedor' }), 'Ana');
    expect(await within(lista).findByText('1–14 de 14 clientes')).toBeInTheDocument();
    expect(within(lista).queryByText(/^Atacadão Nordeste/)).toBeNull();
  });
});

describe('Carteira de clientes: o cabeçalho é o das outras tabelas', () => {
  it('nome com número em ordem natural ("Loja 2" antes de "Loja 10"), e a seta só na coluna escolhida', async () => {
    const nomes = ['Loja 10', 'Loja 2', 'Loja 1'];
    const payload: PainelPayload = {
      ...base,
      cartoes: base.cartoes.map((c): typeof c => {
        if (c.id !== 'clientes-segmento') return c;
        const lista = c as CartaoLista;
        return {
          ...lista,
          paginada: null,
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

describe('Carteira de clientes: a lista paginada na API (resposta do back de 15/12/2026)', () => {
  const lista = () => porSegmento();
  const conta = () => within(lista()).getByRole('status');
  const paginas = () => within(lista()).getByRole('navigation', { name: /Páginas de/ });

  it('a primeira página vem com a tela, sem pedir à parte, com "1–50 de 2.180" e as páginas', async () => {
    const api = criarMockClient({ atrasoMs: 0 });
    const pedir = vi.spyOn(api, 'obterLinhas');
    abrir('/demo/carteira', api);
    await screen.findByRole('heading', { level: 2, name: /Clientes por segmento/ });
    expect(conta()).toHaveTextContent('1–50 de 2.180 clientes');
    expect(within(lista()).getAllByRole('row')).toHaveLength(51);
    expect(within(paginas()).getByText('Página 1 de 44')).toBeInTheDocument();
    expect(within(paginas()).getByRole('button', { name: /Anterior/ })).toBeDisabled();
    // o segmento é o primeiro filtro da barra, sem "Ver todos os N"
    const filtros = within(lista()).getAllByRole('combobox');
    expect(filtros.map((f) => f.getAttribute('aria-label'))).toEqual(['Segmento', 'Vendedor']);
    expect(within(lista()).queryByRole('button', { name: /Ver todos os/ })).toBeNull();
    expect(pedir).not.toHaveBeenCalled();
  });

  it('a matriz e o filtro Segmento são a mesma escolha, e vão para a API', async () => {
    const api = criarMockClient({ atrasoMs: 0 });
    const pedir = vi.spyOn(api, 'obterLinhas');
    const { user } = abrir('/demo/carteira', api);
    await screen.findByRole('heading', { level: 2, name: /Clientes por segmento/ });
    const segmento = () => within(lista()).getByRole('combobox', { name: 'Segmento' });

    const campeoes = within(within(matriz()).getByRole('list')).getByRole('button', { name: /^Campeões/ });
    await user.click(campeoes);
    expect(segmento()).toHaveValue('camp');
    expect(pedir).toHaveBeenLastCalledWith(
      'demo',
      'carteira',
      'clientes-segmento',
      { pagina: 1, busca: undefined, ordem: 2, direcao: 'desc', filtros: { segmento: 'camp' } },
      expect.anything(),
      expect.anything(),
    );
    // no mock, só as 50 da fixture: 28 Campeões
    expect(await within(lista()).findByText('1–28 de 28 clientes')).toBeInTheDocument();
    // sem o chip: o filtro da barra já diz o segmento
    expect(within(lista()).queryByRole('button', { name: /Tirar o filtro/ })).toBeNull();

    await user.selectOptions(segmento(), 'Todos os segmentos');
    expect(campeoes).toHaveAttribute('aria-pressed', 'false');
    expect(conta()).toHaveTextContent('1–50 de 2.180 clientes');

    await user.selectOptions(segmento(), 'Em risco');
    expect(
      within(within(matriz()).getByRole('list')).getByRole('button', { name: /^Em risco/ }),
    ).toHaveAttribute('aria-pressed', 'true');
  });

  it('Próxima e Anterior pedem a página, e a coluna e a busca voltam para a página 1', async () => {
    const api = criarMockClient({ atrasoMs: 0 });
    const pedir = vi
      .spyOn(api, 'obterLinhas')
      .mockImplementation(async (_c, _t, _k, pedido) => paginaFalsa(pedido.pagina, 2180));
    const { user } = abrir('/demo/carteira', api);
    await screen.findByRole('heading', { level: 2, name: /Clientes por segmento/ });

    await user.click(within(paginas()).getByRole('button', { name: /Próxima/ }));
    expect(await within(lista()).findByText('51–52 de 2.180 clientes')).toBeInTheDocument();
    expect(pedir).toHaveBeenLastCalledWith(
      'demo',
      'carteira',
      'clientes-segmento',
      expect.objectContaining({ pagina: 2, ordem: 2, direcao: 'desc', filtros: {} }),
      expect.anything(),
      expect.anything(),
    );
    expect(within(paginas()).getByText('Página 2 de 44')).toBeInTheDocument();
    await user.click(within(paginas()).getByRole('button', { name: /Anterior/ }));
    // a página 1 sem filtro é a que veio com a tela
    expect(conta()).toHaveTextContent('1–50 de 2.180 clientes');

    // na página 2, a coluna volta para a 1
    await user.click(within(paginas()).getByRole('button', { name: /Próxima/ }));
    await within(lista()).findByText('51–52 de 2.180 clientes');
    const vendas = within(lista()).getByRole('columnheader', { name: /Vendas 12 meses/ });
    await user.click(within(vendas).getByRole('button'));
    expect(vendas).toHaveAttribute('aria-sort', 'ascending');
    expect(await within(lista()).findByText('1–2 de 2.180 clientes')).toBeInTheDocument();
    expect(pedir).toHaveBeenLastCalledWith(
      'demo',
      'carteira',
      'clientes-segmento',
      expect.objectContaining({ pagina: 1, ordem: 2, direcao: 'asc' }),
      expect.anything(),
      expect.anything(),
    );

    // a busca vai depois que a pessoa para de digitar, numa chamada só
    const antes = pedir.mock.calls.length;
    await user.type(within(lista()).getByRole('searchbox', { name: 'Buscar cliente ou cidade' }), 'vitoria');
    await waitFor(() =>
      expect(pedir).toHaveBeenLastCalledWith(
        'demo',
        'carteira',
        'clientes-segmento',
        expect.objectContaining({ pagina: 1, busca: 'vitoria' }),
        expect.anything(),
        expect.anything(),
      ),
    );
    expect(pedir.mock.calls.length).toBe(antes + 1);
  });

  it('página além do fim volta para a última', async () => {
    const api = criarMockClient({ atrasoMs: 0 });
    const pedir = vi
      .spyOn(api, 'obterLinhas')
      .mockImplementation(async (_c, _t, _k, pedido) =>
        pedido.pagina === 2 ? { ...paginaFalsa(2, 40), linhas: [] } : paginaFalsa(pedido.pagina, 40),
      );
    const { user } = abrir('/demo/carteira', api);
    await screen.findByRole('heading', { level: 2, name: /Clientes por segmento/ });
    await user.click(within(paginas()).getByRole('button', { name: /Próxima/ }));
    await waitFor(() =>
      expect(pedir).toHaveBeenCalledWith(
        'demo',
        'carteira',
        'clientes-segmento',
        expect.objectContaining({ pagina: 2 }),
        expect.anything(),
        expect.anything(),
      ),
    );
    // volta para a página 1, a que veio com a tela
    expect(await within(lista()).findByText('1–50 de 2.180 clientes')).toBeInTheDocument();
  });

  it('o 422 "Filtro inválido." limpa os filtros; outra falha mostra o texto e "Tentar de novo"', async () => {
    const api = criarMockClient({ atrasoMs: 0 });
    vi.spyOn(api, 'obterLinhas').mockImplementation(async (_c, _t, _k, pedido) => {
      if (pedido.filtros?.vendedor) throw new ApiErro(422, 'Filtro inválido.');
      if (pedido.busca) throw new ApiErro(403, 'Você não tem acesso a esta tela.');
      return paginaFalsa(pedido.pagina, 2180);
    });
    const { user } = abrir('/demo/carteira', api);
    await screen.findByRole('heading', { level: 2, name: /Clientes por segmento/ });
    const vendedor = within(lista()).getByRole('combobox', { name: 'Vendedor' });
    await user.selectOptions(vendedor, 'Ana');
    await waitFor(() => expect(vendedor).toHaveValue(''));
    expect(conta()).toHaveTextContent('1–50 de 2.180 clientes');

    await user.type(within(lista()).getByRole('searchbox', { name: 'Buscar cliente ou cidade' }), 'x');
    expect(await within(lista()).findByText(/Você não tem acesso a esta tela/)).toBeInTheDocument();
    expect(within(lista()).getByRole('button', { name: 'Tentar de novo' })).toBeInTheDocument();
  });

  it('o mock confere a página como a API: coluna, filtros e lista sem páginas', async () => {
    const api = criarMockClient({ atrasoMs: 0 });
    const pedir = (pedido: Parameters<ApiClient['obterLinhas']>[3], cartao = 'clientes-segmento') =>
      api.obterLinhas('demo', 'carteira', cartao, pedido);
    const risco = await pedir({ pagina: 1, filtros: { segmento: 'risco' } });
    expect(risco.total).toBe(listaBase.linhas.filter((l) => l.chaves?.segmento === 'risco').length);
    expect(risco.linhas.every((l) => l.chaves?.segmento === 'risco')).toBe(true);
    expect((await pedir({ pagina: 2 })).linhas).toEqual([]);
    await expect(pedir({ pagina: 1, ordem: 9 })).rejects.toThrow('Coluna sem ordem.');
    await expect(pedir({ pagina: 1, filtros: { canal: 'x' } })).rejects.toThrow(
      'Filtro desconhecido: canal.',
    );
    await expect(pedir({ pagina: 1, filtros: { segmento: 'xyz' } })).rejects.toThrow('Filtro inválido.');
    await expect(pedir({ pagina: 1 }, 'sem-comprar')).rejects.toThrow('Esta lista não tem páginas.');
  });
});
