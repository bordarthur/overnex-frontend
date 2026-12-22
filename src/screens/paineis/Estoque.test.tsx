import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { ApiClient } from '../../api/client';
import { criarMockClient, fixturesPainel } from '../../api/mockClient';
import type { CartaoRealIdeal, CartaoTabela, PainelPayload } from '../../contracts/painel';
import { abrirTela, nomesDoMenu } from '../../test/renderizar';

// O Estoque (EST-01) usa o demo do back, pela regra do Power BI da PJ: 16 famílias vendidas em 12 meses,
// médias de 26.189 por mês e R$ 7,00 por unidade, a Picanha zerada.
const abrir = (rota = '/demo/estoque', api?: ApiClient) => abrirTela(rota, api);
const matriz = () => screen.getByRole('article', { name: /Matriz BCG/ });
const acoes = () => screen.getByRole('article', { name: /O que fazer em cada quadrante/ });
const menu = () => nomesDoMenu();

describe('Estoque: Matriz BCG', () => {
  it('é o retrato de hoje: o frescor da API e só os filtros Seção e Classe BCG', async () => {
    abrir();
    expect(await screen.findByRole('heading', { level: 1, name: 'Estoque' })).toBeInTheDocument();
    await screen.findByRole('heading', { level: 2, name: /Matriz BCG/ });
    expect(screen.getByText('Estoque de hoje, 12/10, atualizado às 9h')).toBeInTheDocument();
    const barra = screen.getByRole('group', { name: 'Filtros' });
    expect(within(barra).getByRole('button', { name: /Seção/ })).toBeInTheDocument();
    expect(within(barra).getByRole('button', { name: /Classe BCG/ })).toBeInTheDocument();
    expect(within(barra).queryByRole('button', { name: /Período/ })).toBeNull();
    expect(within(barra).queryByRole('button', { name: /Comparar com/ })).toBeNull();
    // está no menu da empresa da Distribuidora
    expect(menu()).toContain('Estoque');
  });

  it('desenha uma bolha por família, e a família não abre (regra do Power BI da PJ)', async () => {
    abrir();
    await screen.findByRole('heading', { level: 2, name: /Matriz BCG/ });
    expect(within(matriz()).getByText('16 famílias vendidas em 12 meses')).toBeInTheDocument();
    // as legendas dos quadrantes e os rótulos das médias vêm da API
    for (const q of ['Estrela', 'Vaca leiteira', 'Interrogação', 'Abacaxi'])
      expect(within(matriz()).getAllByText(q).length).toBeGreaterThan(0);
    expect(within(matriz()).getByText('média 26.189 por mês')).toBeInTheDocument();
    expect(within(matriz()).getByText('média R$ 7,00')).toBeInTheDocument();
    // a margem por unidade em reais, com 2 casas, no eixo Y
    expect(within(matriz()).getAllByText(/^R\$ \d+,00$/).length).toBeGreaterThan(0);
    expect(within(matriz()).getByText('Cortes nobres')).toBeInTheDocument();
    // `produtos: null`: nenhuma bolha é botão, sem a fileira "Abrir família" e sem o "voltar"
    expect(
      within(matriz()).queryByRole('button', { name: /abrir os produtos|Todas as famílias/ }),
    ).toBeNull();
    expect(within(matriz()).queryByRole('group', { name: 'Abrir uma família' })).toBeNull();
    // sem a nota do produto sem estoque
    expect(within(matriz()).queryByText(/sem estoque/)).toBeNull();
  });

  it('clicar num quadrante filtra pela Classe BCG, e clicar de novo volta a todas', async () => {
    const user = userEvent.setup();
    const { api } = abrir();
    const consultar = vi.spyOn(api, 'obterPainel');
    await screen.findByRole('heading', { level: 2, name: /O que fazer/ });
    const estrela = () => within(acoes()).getByRole('button', { name: /^Estrela/ });
    expect(estrela()).toHaveAttribute('aria-pressed', 'false');
    // o alerta do estoque das Estrelas vem com status crítico
    expect(within(estrela()).getByText('R$ 616 mil')).toHaveClass('t-crit');

    await user.click(estrela());
    await waitFor(() => expect(estrela()).toHaveAttribute('aria-pressed', 'true'));
    expect(consultar).toHaveBeenLastCalledWith('demo', 'estoque', { classe: 'estrela' }, expect.anything());
    expect(
      within(screen.getByRole('group', { name: 'Filtros' })).getByRole('button', { name: /Classe BCG/ }),
    ).toHaveTextContent('Estrela');
    // a matriz fica com as famílias da classe
    await waitFor(() => expect(within(matriz()).getByText('3 famílias Estrela')).toBeInTheDocument());
    expect(
      within(matriz()).queryByRole('button', { name: /abrir os produtos|Todas as famílias/ }),
    ).toBeNull();
    expect(within(matriz()).getByText('Cortes nobres')).toBeInTheDocument();
    // os outros quadrantes ficam apagados
    expect(within(acoes()).getByRole('button', { name: /^Abacaxi/ }).parentElement).toHaveClass(
      'com-escolha',
    );

    await user.click(estrela());
    // de volta ao padrão: a resposta sem filtro já está no cache
    await waitFor(() => expect(estrela()).toHaveAttribute('aria-pressed', 'false'));
    expect(
      within(screen.getByRole('group', { name: 'Filtros' })).getByRole('button', { name: /Classe BCG/ }),
    ).toHaveTextContent('Todas');
  });

  it('"Ver todos os quadrantes" volta a todas as classes', async () => {
    const user = userEvent.setup();
    abrir('/demo/estoque');
    await screen.findByRole('heading', { level: 2, name: /O que fazer/ });
    await user.click(within(acoes()).getByRole('button', { name: /^Abacaxi/ }));
    const todos = await within(acoes()).findByRole('button', { name: 'Ver todos os quadrantes' });
    await user.click(todos);
    await waitFor(() =>
      expect(within(acoes()).queryByRole('button', { name: 'Ver todos os quadrantes' })).toBeNull(),
    );
    expect(within(matriz()).getByText('16 famílias vendidas em 12 meses')).toBeInTheDocument();
  });

  it('com a Seção, a matriz fica só com as famílias dela', async () => {
    const user = userEvent.setup();
    abrir();
    await screen.findByRole('heading', { level: 2, name: /Matriz BCG/ });
    await user.click(
      within(screen.getByRole('group', { name: 'Filtros' })).getByRole('button', { name: /Seção/ }),
    );
    await user.click(screen.getByRole('menuitemradio', { name: 'Aves' }));
    await waitFor(() => expect(within(matriz()).queryByText('Cortes nobres')).toBeNull());
    expect(within(matriz()).getByText('Cortes de frango')).toBeInTheDocument();
    // os quadrantes continuam do mesmo tamanho
    const fundos = [...matriz().querySelectorAll('.qbg')];
    expect(fundos).toHaveLength(4);
    expect(new Set(fundos.map((q) => `${q.getAttribute('width')} x ${q.getAttribute('height')}`)).size).toBe(
      1,
    );
    expect(within(matriz()).getByText('3 famílias vendidas em 12 meses')).toBeInTheDocument();
  });

  it('fica fora do menu da empresa sem unidade da Distribuidora, e a tela responde sem acesso', async () => {
    abrir('/leao-de-ouro/estoque', criarMockClient({ atrasoMs: 0, persona: 'admin' }));
    expect(await screen.findByText(/Você não tem acesso/)).toBeInTheDocument();
    expect(menu()).not.toContain('Estoque');
  });
});

// O resto do painel (fase 3): a fixture faz o papel da API (gerada a partir do demo da matriz).
const cartaoDaFixture = <T extends CartaoPainelTipo>(tipo: T['tipo'], id?: string) =>
  fixturesPainel.estoque.cartoes.find((c) => c.tipo === tipo && (!id || c.id === id)) as T;
type CartaoPainelTipo = PainelPayload['cartoes'][number];
const realIdeal = () => screen.getByRole('article', { name: /Estoque real contra ideal/ });
const linhasDe = (cartao: HTMLElement) => within(cartao).getAllByRole('row').slice(1);

describe('Estoque: o resto do painel', () => {
  it('mostra o topo e o aviso da API', async () => {
    abrir();
    const { destaques, kpis } = fixturesPainel.estoque;
    expect(kpis).toEqual([]);
    for (const d of destaques ?? []) expect((await screen.findAllByText(d.rotulo)).length).toBeGreaterThan(0);
    expect(screen.getByText(/Retrato do estoque de hoje/)).toBeInTheDocument();
  });

  it('o real contra ideal abre seção › família › produto e volta pela trilha', async () => {
    const user = userEvent.setup();
    abrir();
    await screen.findByRole('heading', { level: 2, name: /Estoque real contra ideal/ });
    const cartao = cartaoDaFixture<CartaoRealIdeal>('real-ideal');
    const [secao] = cartao.itens;
    const familia = secao!.itens!.find((f) => !f.outros)!;

    await user.click(within(realIdeal()).getByRole('button', { name: new RegExp(`^${secao!.nome}`) }));
    expect(within(realIdeal()).getByRole('button', { name: 'Todas as seções' })).toBeInTheDocument();
    expect(within(realIdeal()).getByText(secao!.subtituloAberto!)).toBeInTheDocument();
    // a linha "Outros produtos da seção" não abre
    expect(within(realIdeal()).getByText('Outros produtos da seção').closest('button')).toBeNull();

    await user.click(within(realIdeal()).getByRole('button', { name: new RegExp(`^${familia.nome}`) }));
    const trilha = within(realIdeal()).getByRole('navigation', { name: 'Trilha' });
    expect(within(trilha).getByRole('button', { name: secao!.nome })).toBeInTheDocument();
    expect(within(trilha).getByText(familia.nome)).toHaveFocus();
    expect(within(realIdeal()).getByText(familia.itens![0]!.nome)).toBeInTheDocument();

    await user.click(within(trilha).getByRole('button', { name: 'Todas as seções' }));
    expect(within(realIdeal()).queryByRole('button', { name: 'Todas as seções' })).toBeNull();
  });

  it('mostra os quilos embaixo do valor só onde a API manda', async () => {
    abrir();
    await screen.findByRole('heading', { level: 2, name: /Estoque real contra ideal/ });
    const cartao = cartaoDaFixture<CartaoRealIdeal>('real-ideal');
    const comPeso = cartao.itens.find((i) => i.quantidade)!;
    const semPeso = cartao.itens.find((i) => !i.quantidade)!;
    const linha = (nome: string) => within(realIdeal()).getByRole('button', { name: new RegExp(`^${nome}`) });
    expect(linha(comPeso.nome)).toHaveTextContent(comPeso.quantidade!);
    expect(linha(semPeso.nome)).not.toHaveTextContent(/ kg/);

    // nas tabelas, os quilos vêm no `sub` da célula de valor
    const criticos = screen.getByRole('article', { name: /Críticos/ });
    const comKg = cartaoDaFixture<CartaoTabela>('tabela', 'criticos').linhas.find((l) => l.celulas[2]?.sub)!;
    const kg = comKg.celulas[2]?.sub ?? '';
    expect(kg).toMatch(/ kg$/);
    expect(within(criticos).getAllByText(kg).length).toBeGreaterThan(0);
  });

  it('com o filtro Seção, o real contra ideal já começa nela', async () => {
    const user = userEvent.setup();
    abrir();
    await screen.findByRole('heading', { level: 2, name: /Estoque real contra ideal/ });
    await user.click(
      within(screen.getByRole('group', { name: 'Filtros' })).getByRole('button', { name: /Seção/ }),
    );
    await user.click(screen.getByRole('menuitemradio', { name: 'Aves' }));
    const trilha = await within(realIdeal()).findByRole('navigation', { name: 'Trilha' });
    await waitFor(() => expect(within(trilha).getByText('Aves')).toBeInTheDocument());
  });

  it('a saúde do estoque mostra as faixas nos dois grupos do Power BI da PJ', async () => {
    abrir();
    const saude = await screen.findByRole('article', { name: /Saúde do estoque/ });
    expect(
      within(saude)
        .getAllByRole('region')
        .map((r) => r.getAttribute('aria-label')),
    ).toEqual(['Crítico', 'Excesso']);
    expect(within(saude).getByText('Abaixo do ideal')).toBeInTheDocument();
    // o zerado não tem valor
    const zerado = within(saude).getByText('Zerado').closest('li')!;
    expect(zerado).toHaveTextContent('—');
  });

  it('a lista de críticos ordena pelo cabeçalho, mostra as 10 primeiras e os atalhos para o Compras', async () => {
    const user = userEvent.setup();
    abrir();
    const criticos = await screen.findByRole('article', { name: /Críticos: comprar já/ });
    const nomes = () =>
      linhasDe(criticos).map((l) => within(l).getAllByRole('cell')[0]!.firstChild?.textContent);
    const fixture = cartaoDaFixture<CartaoTabela>('tabela', 'criticos');
    const porEstoque = [...fixture.linhas]
      .sort((a, b) => (b.celulas[2]!.ordem as number) - (a.celulas[2]!.ordem as number))
      .map((l) => l.celulas[0]!.valor);

    await user.click(within(criticos).getByRole('button', { name: /^Estoque/ }));
    expect(within(criticos).getByRole('columnheader', { name: /^Estoque/ })).toHaveAttribute(
      'aria-sort',
      'descending',
    );
    // a ordem vale para a lista toda, e o corte (`limite: 10`) vem depois dela
    expect(nomes()).toEqual(porEstoque.slice(0, 10));
    await user.click(within(criticos).getByRole('button', { name: /^Estoque/ }));
    expect(nomes()).toEqual([...porEstoque].reverse().slice(0, 10));
    await user.click(within(criticos).getByRole('button', { name: `Ver todos os ${porEstoque.length}` }));
    expect(nomes()).toEqual([...porEstoque].reverse());

    // os atalhos para o Compras levam a escolha de Negócios junto
    const comprar = within(criticos).getAllByRole('link', { name: 'Comprar →' });
    expect(comprar.length).toBeGreaterThan(0);
    expect(comprar[0]).toHaveAttribute('href', expect.stringMatching(/^\/demo\/compras/));
    expect(
      within(criticos).getByRole('link', { name: 'Ver sugestão de compra em Compras →' }),
    ).toBeInTheDocument();
    expect(within(criticos).getByText(/fora dos principais/)).toBeInTheDocument();
  });

  it('excesso e parados: os principais, a chave troca a lista, e as 10 primeiras com ver todas', async () => {
    const user = userEvent.setup();
    const { api } = abrir();
    const consultar = vi.spyOn(api, 'obterPainel');
    const lista = () => screen.getByRole('article', { name: /Excesso e parados/ });
    await screen.findByRole('heading', { level: 2, name: /Excesso e parados/ });
    // o padrão traz só os principais, abaixo do limite: sem o "Ver todas"
    const principais = cartaoDaFixture<CartaoTabela>('tabela', 'excesso-parados').linhas.length;
    expect(linhasDe(lista())).toHaveLength(principais);
    expect(within(lista()).queryByRole('button', { name: /^Ver todas/ })).toBeNull();

    await user.click(within(lista()).getByRole('button', { name: 'Excesso' }));
    await waitFor(() =>
      expect(consultar).toHaveBeenLastCalledWith('demo', 'estoque', { lista: 'excesso' }, expect.anything()),
    );
    await waitFor(() => expect(linhasDe(lista())).toHaveLength(10));
    await user.click(within(lista()).getByRole('button', { name: 'Ver todos os 19' }));
    expect(linhasDe(lista())).toHaveLength(19);
    expect(within(lista()).getByRole('button', { name: 'Ver só os 10 primeiros' })).toBeInTheDocument();

    await user.click(within(lista()).getByRole('button', { name: 'Parados' }));
    await waitFor(() =>
      expect(consultar).toHaveBeenLastCalledWith('demo', 'estoque', { lista: 'parados' }, expect.anything()),
    );
    await waitFor(() => expect(linhasDe(lista())).toHaveLength(4));
  });
});
