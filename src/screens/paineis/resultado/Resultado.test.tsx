import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { fixturesPainel } from '../../../api/mockClient';
import type { Cartao } from '../../../contracts/painel';
import { renderizarApp } from '../../../test/renderizar';
import { linhasDoResultado } from './linhas';

const cartao = (titulo: RegExp) => screen.findByRole('article', { name: titulo });

describe('Resultado no padrão M3.8', () => {
  it('a linha de números do topo traz os 4 apoios da API, com a referência embaixo', async () => {
    renderizarApp('/demo/resultado');
    const linha = (await screen.findByText('Margem bruta', { selector: '.vgx-li-l' })).closest(
      '.vgx-linha',
    ) as HTMLElement;
    expect(linha.querySelectorAll('.vgx-li')).toHaveLength(4);
    expect(within(linha).getByText('R$ 2,25 mi de lucro bruto')).toBeInTheDocument();
    expect(
      within(linha).getByText('69% da receita líquida cobre os custos e as despesas'),
    ).toBeInTheDocument();
    expect(screen.queryByText('Maior ofensor')).toBeNull();
    // os 3 destaques são os cartões pequenos, com o minigráfico
    expect(document.querySelector('.vgx-grid.vd-topo')).toHaveClass('n-3');
  });

  it('dois cartões seguidos que somam 12 colunas ficam lado a lado', async () => {
    renderizarApp('/demo/resultado');
    const cascata = await cartao(/^DRE em cascata/);
    const par = cascata.closest('.res-par') as HTMLElement;
    expect(par).not.toBeNull();
    expect(within(par).getByRole('article', { name: /^Ponto de equilíbrio/ })).toBeInTheDocument();
    expect((await cartao(/^DRE gerencial/)).closest('.res-par')).toBeNull();
  });

  it('o título abre a caixa com a explicação; uma por vez', async () => {
    const user = userEvent.setup();
    renderizarApp('/demo/resultado');
    const pe = await cartao(/^Ponto de equilíbrio/);
    await user.click(within(pe).getByRole('button', { name: 'Ponto de equilíbrio' }));
    const caixa = screen.getByRole('region', { name: 'Sobre Ponto de equilíbrio' });
    expect(within(caixa).getByText(/Sai da conta despesas fixas/)).toBeInTheDocument();
    const desvios = await cartao(/^Maiores desvios/);
    await user.click(within(desvios).getByRole('button', { name: 'Maiores desvios contra o orçado' }));
    expect(screen.getAllByRole('region', { name: /^Sobre / })).toHaveLength(1);
  });

  it('mês a mês: a legenda da API e a chave de cores, que só troca o desenho', async () => {
    const user = userEvent.setup();
    renderizarApp('/demo/resultado');
    const doze = await cartao(/^Resultado mês a mês/);
    expect(within(doze).getByText('Pior que o orçamento')).toBeInTheDocument();
    const cores = within(doze).getByRole('group', { name: 'Cores do gráfico mensal' });
    const azul = within(cores).getByRole('button', { name: 'Azul e laranja' });
    expect(azul).toHaveAttribute('aria-pressed', 'true');
    expect(doze.querySelector('.res-cores-azul-laranja')).not.toBeNull();
    await user.click(within(cores).getByRole('button', { name: 'Cinza e vermelho' }));
    expect(azul).toHaveAttribute('aria-pressed', 'false');
    expect(doze.querySelector('.res-cores-cinza-vermelho')).not.toBeNull();
    // os 6 gráficos continuam
    expect(within(doze).getAllByRole('heading', { level: 3 })).toHaveLength(6);
  });

  it('ponto de equilíbrio: cada parte tem a dica pronta da API, também pelo teclado', async () => {
    renderizarApp('/demo/resultado');
    const pe = await cartao(/^Ponto de equilíbrio/);
    const equilibrio = within(pe).getByLabelText(
      'Ponto de equilíbrio · R$ 4.720.000 · 69% da receita líquida',
    );
    expect(equilibrio).toHaveAttribute('tabindex', '0');
    fireEvent.focus(equilibrio);
    const dica = document.querySelector('.tip.on');
    expect(dica).toHaveTextContent('Ponto de equilíbrio · R$ 4.720.000 · 69% da receita líquida');
    fireEvent.blur(equilibrio);
    expect(document.querySelector('.tip.on')).toBeNull();
  });

  it('as células da DRE e da tabela levam o nome da coluna (viram cartões em tela estreita)', async () => {
    renderizarApp('/demo/resultado');
    const dre = await cartao(/^DRE gerencial/);
    const linha = within(dre).getAllByRole('row')[1]!;
    expect(within(linha).getByRole('cell', { name: '6.950.000' })).toHaveAttribute('data-label', 'Realizado');
    expect(within(linha).getByRole('cell', { name: '6.800.000' })).toHaveAttribute('data-label', 'Orçado');
    const tabela = await cartao(/^Tabela financeira/);
    expect(within(tabela).getByRole('cell', { name: '7,02 mi' })).toHaveAttribute('data-label', 'dez-25');
  });
});

describe('linhasDoResultado', () => {
  const c = (id: string, largura: Cartao['largura']) => ({ id, largura }) as Cartao;

  it('junta dois seguidos que somam 12 e deixa os outros sozinhos, na ordem', () => {
    const linhas = linhasDoResultado([c('a', 12), c('b', 6), c('c', 6), c('d', 7), c('e', 12), c('f', 4)]);
    expect(linhas.map((l) => (l.par ? l.cartoes.map((x) => x.id).join('+') : l.cartao.id))).toEqual([
      'a',
      'b+c',
      'd',
      'e',
      'f',
    ]);
  });
});

// a fixture do mock segue o contrato novo
it('fixture do Resultado: topo no padrão vgx e cabeçalho novo em todos os cartões', () => {
  const r = fixturesPainel.resultado;
  expect(r.destaques.every((d) => 'padrao' in d && d.padrao === 'vgx')).toBe(true);
  expect(r.cartoes.every((x) => 'cabecalho' in x && x.cabecalho === 'vgx')).toBe(true);
});
