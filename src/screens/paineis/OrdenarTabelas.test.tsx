import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { criarMockClient, fixturesPainel } from '../../api/mockClient';
import type { CartaoTabela, Status } from '../../contracts/painel';
import type { CartaoRpCobrar } from '../../contracts/receberPagar';
import { renderizarApp } from '../../test/renderizar';

// A ordenação e a busca das tabelas dos painéis (decisão de 04/12/2026): o front ordena pelo que a
// célula mostra, e a API pode desligar a tabela (`ordenar: false`) ou mandar os filtros.

const abrir = (rota: string) => {
  renderizarApp(rota, undefined, criarMockClient({ atrasoMs: 0 }));
  return userEvent.setup();
};
const cartao = (titulo: RegExp) => screen.findByRole('article', { name: titulo });
const linhas = (el: HTMLElement) => within(el).getAllByRole('row').slice(1);

describe('tabelas dos painéis: ordenação e busca', () => {
  it('"Quem cobrar hoje" (padrão M3.8) fica na ordem da API, sem ordenar nem buscar, e abre todas as linhas', async () => {
    const user = abrir('/demo/receber-pagar');
    const cobrar = await cartao(/^Quem cobrar hoje/);
    const fixture = fixturesPainel['receber-pagar'].cartoes.find((c) => c.id === 'cobrar') as CartaoRpCobrar;
    const nomes = () =>
      within(cobrar)
        .getAllByRole('rowheader')
        .map((h) => h.firstChild?.textContent);
    expect(within(cobrar).queryByRole('searchbox')).toBeNull();
    expect(within(cobrar).queryByRole('button', { name: /^Vencido/ })).toBeNull();
    expect(nomes()).toEqual(fixture.linhas.slice(0, fixture.primeiras).map((l) => l.nome));
    await user.click(within(cobrar).getByRole('button', { name: fixture.botoes.todos }));
    expect(nomes()).toEqual(fixture.linhas.map((l) => l.nome));
  });

  it('tabela curta ordena sem busca; a pílula sem `ordem` não ordena', async () => {
    // uma tabela curta de linhas de produto (o formato antigo, que os outros painéis ainda usam)
    const linhasProduto: CartaoTabela = {
      id: 'linhas-produto',
      tipo: 'tabela',
      largura: 12,
      titulo: 'Linhas de produto',
      colunas: [{ rotulo: 'Linha', alinhar: 'esquerda' }, { rotulo: 'Receita' }, { rotulo: 'Farol' }],
      linhas: [
        ['Aves', 458000, 'saudavel', 1],
        ['Bovinos', 741000, 'critico', 3],
        ['Suínos', 262000, 'atencao', 2],
      ].map(([nome, receita, pill, ordem]) => ({
        celulas: [
          { valor: nome as string },
          { valor: { valor: receita as number, unidade: 'brl' as const } },
          { pill: pill as Status, ordem: ordem as number },
        ],
      })),
    };
    renderizarApp(
      '/demo/vendas',
      undefined,
      criarMockClient({
        atrasoMs: 0,
        paineis: { ...fixturesPainel, vendas: { ...fixturesPainel.vendas, cartoes: [linhasProduto] } },
      }),
    );
    const user = userEvent.setup();
    const produtos = await cartao(/^Linhas de produto/);
    expect(within(produtos).queryByRole('searchbox')).toBeNull();
    // o Farol ordena pelo `ordem` da API: o mais grave primeiro
    await user.click(within(produtos).getByRole('button', { name: /^Farol/ }));
    // o farol é só o sinal (manual M3.8, 5.5): o nome do status fica no rótulo da imagem
    const farois = linhas(produtos).map(
      (l) =>
        within(l).getAllByRole('cell')[2]!.querySelector('[role="img"]')?.getAttribute('aria-label') ?? '',
    );
    expect(farois[0]).toMatch(/Crítico/i);
    expect(within(produtos).getByRole('button', { name: /^Receita/ })).toBeInTheDocument();
  });

  it('com `ordenar: false` e nas variantes de tendência e semana a semana, fica a ordem da API', async () => {
    abrir('/demo/resultado');
    const financeira = await cartao(/^Tabela financeira mês a mês/);
    expect(within(financeira).queryAllByRole('button', { name: /set-26|Indicador/ })).toHaveLength(0);
    expect(within(financeira).queryByRole('searchbox')).toBeNull();
  });

  it('as coortes da Inadimplência ficam na ordem das safras', async () => {
    abrir('/demo/receber-pagar');
    const safra = await cartao(/^Inadimplência por mês de vencimento/);
    expect(within(safra).queryByRole('button', { name: /dias/ })).toBeNull();
  });

  it('"Indicadores por vendedor" filtra pelo canal', async () => {
    const user = abrir('/demo/equipe-comercial');
    const report = await cartao(/^Indicadores por vendedor/);
    await user.selectOptions(within(report).getByRole('combobox', { name: 'Canal' }), 'Varejo');
    for (const l of linhas(report)) expect(within(l).getAllByRole('cell')[1]).toHaveTextContent('Varejo');
    expect(within(report).getByRole('status')).toHaveTextContent(/de 6$/);
  });

  it('"Indicadores por vendedor" com "–" da API: no fim nos dois sentidos e fora do filtro', async () => {
    const base = fixturesPainel['equipe-comercial'];
    // Carla, a primeira linha, sem canal e sem meta
    const cartoes = base.cartoes.map((c) => {
      if (c.id !== 'report-equipe') return c;
      const tabela = structuredClone(c) as CartaoTabela;
      const [carla] = tabela.linhas;
      carla!.celulas[1] = { valor: '–' };
      carla!.celulas[2] = { valor: '–' };
      return tabela;
    });
    renderizarApp(
      '/demo/equipe-comercial',
      undefined,
      criarMockClient({
        atrasoMs: 0,
        paineis: { ...fixturesPainel, 'equipe-comercial': { ...base, cartoes } },
      }),
    );
    const user = userEvent.setup();
    const report = await cartao(/^Indicadores por vendedor/);
    const ultima = () => within(linhas(report).at(-1)!).getAllByRole('cell')[0];
    const meta = within(report).getByRole('button', { name: /^Meta do mês/ });
    await user.click(meta);
    expect(ultima()).toHaveTextContent('Carla Mota');
    await user.click(meta);
    expect(ultima()).toHaveTextContent('Carla Mota');

    const canal = within(report).getByRole('combobox', { name: 'Canal' });
    expect(
      within(canal)
        .getAllByRole('option')
        .map((o) => o.textContent),
    ).toEqual(['Todos os canais', 'Atacado', 'Televendas', 'Varejo']);
  });

  it('"Produtividade por setor" ordena pelo cabeçalho, menos o mês (um indicador por linha), e o gráfico aberto fica', async () => {
    const user = abrir('/demo/pessoas');
    const produtividade = await cartao(/^Produtividade por setor/);
    const setores = () =>
      linhas(produtividade).map((l) => within(l).getAllByRole('rowheader')[0]!.textContent);
    const aberto = within(produtividade).getByRole('heading', { level: 3 }).textContent;

    expect(within(produtividade).queryByRole('button', { name: /^Setembro/ })).toBeNull();
    await user.click(within(produtividade).getByRole('button', { name: /^Pessoas/ }));
    expect(setores()).toEqual(['Logística', 'Comercial', 'Administrativo', 'Expedição', 'Financeiro']);
    await user.click(within(produtividade).getByRole('button', { name: /^Setor/ }));
    expect(setores()).toEqual(['Administrativo', 'Comercial', 'Expedição', 'Financeiro', 'Logística']);
    expect(within(produtividade).getByRole('heading', { level: 3 })).toHaveTextContent(aberto ?? '');
  });
});
