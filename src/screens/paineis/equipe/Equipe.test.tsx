import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { criarMockClient, fixturesPainel } from '../../../api/mockClient';
import type { Cartao } from '../../../contracts/painel';
import { renderizarApp } from '../../../test/renderizar';
import { linhasDaTela } from './pares';

// Equipe comercial no padrão M3.8 (mockup M3.11.4): o que é próprio dela. O topo (cartões pequenos e a
// linha de números) e as peças comuns têm os testes da base.

const abrir = () => {
  renderizarApp('/demo/equipe-comercial', undefined, criarMockClient({ atrasoMs: 0 }));
  return userEvent.setup();
};
const cartao = (titulo: RegExp) => screen.findByRole('article', { name: titulo }, { timeout: 5000 });
const cabecalhos = (el: HTMLElement) =>
  within(el)
    .getAllByRole('columnheader')
    .map((th) => th.textContent);

describe('Equipe comercial no padrão M3.8', () => {
  it('topo: os destaques viram cartões pequenos com status e os apoios, a linha de números', async () => {
    const user = abrir();
    const projecao = await screen.findByRole('button', { name: /^Projeção da equipe/ }, { timeout: 5000 });
    expect(projecao).toHaveClass('st-warn');
    expect(projecao).toHaveTextContent('da meta de R$ 6,90 mi');
    await user.click(projecao);
    expect(screen.getByRole('region', { name: 'Sobre Projeção da equipe' })).toHaveTextContent(
      /soma das projeções/,
    );
    expect(screen.getByRole('button', { name: /^Vencido nas carteiras/ })).toHaveTextContent('R$ 528 mil');
  });

  it('"Destaques do mês": quadros com o rótulo pronto, o nome e o filete do status', async () => {
    abrir();
    const destaques = await screen.findByRole('region', { name: 'Destaques do mês' }, { timeout: 5000 });
    const quadros = within(destaques).getAllByRole('article');
    expect(quadros).toHaveLength(4);
    expect(within(quadros[0]!).getByRole('heading', { level: 3 })).toHaveTextContent(
      'Destaque · Mais vendas',
    );
    expect(quadros[0]).toHaveClass('st-ok');
    expect(quadros[3]).toHaveTextContent('Atenção! Precisa de apoio');
    expect(quadros[3]).toHaveClass('st-crit');
    expect(within(quadros[3]!).getByRole('img', { name: 'Crítico' })).toBeInTheDocument();
  });

  it('cartões grandes: o "i" e a caixa do título; Ranking e Rampa lado a lado, barras sem vermelho', async () => {
    const user = abrir();
    const ranking = await cartao(/^Ranking por projeção/);
    expect(ranking).toHaveClass('vd-card');
    expect(ranking.parentElement).toHaveClass('eq-par');
    expect(ranking.parentElement).toContainElement(await cartao(/^Rampa dos vendedores novos/));
    expect(ranking.querySelectorAll('.ab-v.ok')).toHaveLength(2);
    expect(ranking.querySelectorAll('.ab-v.warn')).toHaveLength(2);
    // o crítico vai no sinal antes do atingimento, com o número em tinta (manual M3.8, regra 1); a barra
    // fica laranja pelo CSS
    const pct = within(ranking).getByText('82%').closest<HTMLElement>('.pct')!;
    expect(pct).not.toHaveClass('t-crit');
    expect(within(pct).getByRole('img', { name: 'Crítico' })).toBeInTheDocument();

    await user.click(within(ranking).getByRole('button', { name: 'Ranking por projeção' }));
    expect(screen.getByRole('region', { name: 'Sobre Ranking por projeção' })).toHaveTextContent(
      /Do maior para o menor atingimento/,
    );
  });

  it('"Indicadores por vendedor": a chave troca o grupo de colunas e cada célula leva o rótulo', async () => {
    const user = abrir();
    const ind = await cartao(/^Indicadores por vendedor/);
    const chave = within(ind).getByRole('group', { name: 'Indicadores' });
    expect(within(chave).getByRole('button', { name: 'Vendas e projeção' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(cabecalhos(ind)).toEqual(['Vendedor', 'Canal', 'Meta do mês', 'Vendido', 'Projeção', '% da meta']);
    const celula = within(ind).getAllByRole('row')[1]!.querySelectorAll('td')[5];
    expect(celula).toHaveAttribute('data-label', '% da meta');

    await user.click(within(chave).getByRole('button', { name: 'Margem e carteira' }));
    expect(cabecalhos(ind)).toEqual(['Vendedor', 'Margem', 'Vencido na carteira', 'Prazo de recebimento']);
    // o filtro de Canal só vale no grupo que tem a coluna
    expect(within(ind).queryByRole('combobox', { name: 'Canal' })).toBeNull();
  });

  it('o "Mapa de produtividade" saiu da tela: a API não manda mais', async () => {
    abrir();
    await cartao(/^Indicadores por vendedor/);
    expect(screen.queryByRole('article', { name: /^Mapa de produtividade/ })).toBeNull();
  });

  it('"Indicadores por vendedor": a legenda do farol das células vem da API', async () => {
    // o demo do back não traz a `legenda` que a API manda: entra aqui
    const base = fixturesPainel['equipe-comercial'];
    const legendaDaApi = [
      { nome: 'No ritmo da meta', marca: 'quadrado-saudavel' },
      { nome: 'Perto da meta', marca: 'quadrado-atencao' },
      { nome: 'Abaixo da meta', marca: 'quadrado-critico' },
    ];
    const cartoes = base.cartoes.map((c) =>
      c.id === 'report-equipe' ? { ...c, legenda: legendaDaApi } : c,
    ) as Cartao[];
    renderizarApp(
      '/demo/equipe-comercial',
      undefined,
      criarMockClient({
        atrasoMs: 0,
        paineis: { ...fixturesPainel, 'equipe-comercial': { ...base, cartoes } },
      }),
    );
    const ind = await cartao(/^Indicadores por vendedor/);
    const legenda = ind.querySelector('.legend')!;
    expect([...legenda.querySelectorAll('span')].map((s) => s.textContent)).toEqual([
      'No ritmo da meta',
      'Perto da meta',
      'Abaixo da meta',
    ]);
    expect(legenda.querySelector('i.quadrado-saudavel')).not.toBeNull();
    expect(legenda.querySelector('i.quadrado-critico')).not.toBeNull();
  });
});

describe('linhasDaTela', () => {
  const c = (id: string, largura: number) => ({ id, largura }) as unknown as Cartao;
  it('junta dois seguidos que somam 12 e deixa os outros sozinhos', () => {
    const linhas = linhasDaTela([c('a', 12), c('b', 8), c('d', 4), c('e', 7), c('f', 12)]);
    expect(linhas.map((l) => (l.par ? l.cartoes.map((x) => x.id).join('+') : l.cartao.id))).toEqual([
      'a',
      'b+d',
      'e',
      'f',
    ]);
  });
});
