import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { criarMockClient, fixturesPainel } from '../../api/mockClient';
import type { CartaoTabela } from '../../contracts/painel';
import { renderizarApp } from '../../test/renderizar';

// A ordenação e a busca das tabelas dos painéis (decisão de 04/12/2026): o front ordena pelo que a
// célula mostra, e a API pode desligar a tabela (`ordenar: false`) ou mandar os filtros.

const abrir = (rota: string) => {
  renderizarApp(rota, undefined, criarMockClient({ atrasoMs: 0 }));
  return userEvent.setup();
};
const cartao = (titulo: RegExp) => screen.findByRole('article', { name: titulo });
const linhas = (el: HTMLElement) => within(el).getAllByRole('row').slice(1);
const primeiraColuna = (el: HTMLElement) =>
  linhas(el).map((l) => within(l).getAllByRole('cell')[0]!.firstChild?.textContent);
const tabelaDaFixture = (tela: keyof typeof fixturesPainel, id: string) =>
  fixturesPainel[tela].cartoes.find((c) => c.id === id) as CartaoTabela;

describe('tabelas dos painéis: ordenação e busca', () => {
  it('"Quem cobrar hoje" ordena pelo número, pela Chance da API e filtra por vendedor e pela busca', async () => {
    const user = abrir('/demo/receber-pagar');
    const cobrar = await cartao(/^Quem cobrar hoje/);
    const fixture = tabelaDaFixture('receber-pagar', 'quem-cobrar');
    const nome = (i: number) => fixture.linhas[i]!.celulas[0]!.valor as string;
    const vencido = (i: number) => {
      const v = fixture.linhas[i]!.celulas[1]!.valor;
      return typeof v === 'object' ? v.valor : 0;
    };
    const indices = fixture.linhas.map((_, i) => i);

    // número: o primeiro clique é do maior para o menor, o segundo inverte
    await user.click(within(cobrar).getByRole('button', { name: /^Vencido/ }));
    expect(within(cobrar).getByRole('columnheader', { name: /^Vencido/ })).toHaveAttribute(
      'aria-sort',
      'descending',
    );
    const porVencido = [...indices].sort((a, b) => vencido(b) - vencido(a) || a - b).map(nome);
    expect(primeiraColuna(cobrar)).toEqual(porVencido);
    await user.click(within(cobrar).getByRole('button', { name: /^Vencido/ }));
    expect(primeiraColuna(cobrar)[0]).toBe(porVencido.at(-1));

    // a Chance é pílula: ordena pelo `ordem` da API (Alta primeiro), e "sem histórico" fica no fim
    await user.click(within(cobrar).getByRole('button', { name: /^Chance/ }));
    const chances = linhas(cobrar).map((l) => within(l).getAllByRole('cell')[3]!.textContent);
    expect(chances[0]).toMatch(/Alta/);
    expect(chances.at(-1)).toMatch(/sem histórico/);

    // os filtros da API, com as opções tiradas da coluna
    const vendedor = within(cobrar).getByRole('combobox', { name: 'Vendedor' });
    expect(
      within(vendedor)
        .getAllByRole('option')
        .map((o) => o.textContent),
    ).toEqual(['Todos os vendedores', 'Ana', 'Bruno', 'Carla', 'Diego', 'Elisa', 'Fábio']);
    expect(
      within(within(cobrar).getByRole('combobox', { name: 'Chance' }))
        .getAllByRole('option')
        .map((o) => o.textContent),
    ).toEqual(['Todas as chances', 'Alta', 'Média', 'Baixa', 'sem histórico']);
    await user.selectOptions(vendedor, 'Ana');
    const daAna = indices.filter((i) => fixture.linhas[i]!.celulas[4]!.valor === 'Ana');
    expect(linhas(cobrar)).toHaveLength(daAna.length);
    expect(within(cobrar).getByRole('status')).toHaveTextContent(`${daAna.length} de ${indices.length}`);
    await user.selectOptions(vendedor, '');

    // a busca, que a tabela comprida ganha sem a API pedir, olha o que a linha mostra
    const busca = within(cobrar).getByRole('searchbox', { name: 'Procurar na tabela' });
    await user.type(busca, 'aurora');
    expect(primeiraColuna(cobrar)).toEqual(['Mercantil Aurora']);
    await user.clear(busca);
    await user.type(busca, 'xyz');
    expect(within(cobrar).getByText('Nada encontrado com essa busca.')).toBeInTheDocument();
  });

  it('tabela curta ordena sem busca; a pílula sem `ordem` não ordena', async () => {
    const user = abrir('/demo/vendas');
    const produtos = await cartao(/^Linhas de produto/);
    expect(within(produtos).queryByRole('searchbox')).toBeNull();
    // o Farol ordena pelo `ordem` da API: o mais grave primeiro
    await user.click(within(produtos).getByRole('button', { name: /^Farol/ }));
    const farois = linhas(produtos).map((l) => within(l).getAllByRole('cell')[6]!.textContent);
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

  it('"Report da equipe" filtra pelo canal', async () => {
    const user = abrir('/demo/equipe-comercial');
    const report = await cartao(/^Report da equipe/);
    await user.selectOptions(within(report).getByRole('combobox', { name: 'Canal' }), 'Varejo');
    for (const l of linhas(report)) expect(within(l).getAllByRole('cell')[1]).toHaveTextContent('Varejo');
    expect(within(report).getByRole('status')).toHaveTextContent(/de 6$/);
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
