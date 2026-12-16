import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import fixture from '../../api/fixtures/visao-geral.json';
import type { Secao } from '../../contracts/visaoGeral';
import type { CartaoVgxPar } from '../../contracts/visaoGeralNovo';
import { Sugestao } from './BlocosPar';
import { SecaoVisaoGeral } from './SecaoVisaoGeral';

const secao: Secao = {
  id: 'financeiro',
  titulo: 'Financeiro',
  modulo: null,
  resumo: 'O caixa da empresa.',
  kpis: [],
  indicadores: [],
  cartoes: [
    {
      tipo: 'vgx-janelas',
      id: 'janelas',
      titulo: 'Caixa nos próximos dias',
      status: 'atencao',
      modos: [{ id: 'lancado', rotulo: 'Só o lançado', comFalta: false, status: 'atencao' }],
      legenda: { saldo: null, receber: 'A receber', pagar: 'A pagar', falta: 'Contas a lançar' },
      saldo: null,
      minimo: null,
      janelas: [
        {
          titulo: '7 dias',
          ate: 'até 19/10',
          receber: { valor: 1230000, unidade: 'brl' },
          pagar: { valor: 530000, unidade: 'brl' },
          falta: { valor: 892000, unidade: 'brl' },
          fim: {
            lancado: { valor: { valor: 700000, unidade: 'brl' }, status: 'atencao', texto: 'sobra' },
          },
        },
      ],
    },
    // sem blocos: o cartão vem vazio, sem quebrar a seção
    { tipo: 'vgx-par', id: 'estoque-par', titulo: 'Estoque', blocos: [] },
  ],
};

describe('cartões de seção do padrão M3.8 na Visão geral', () => {
  it('vgx-janelas desenha a cascata comum e conta o status do cartão na faixa', () => {
    render(
      <MemoryRouter>
        <SecaoVisaoGeral secao={secao} periodos={[]} soLeitura />
      </MemoryRouter>,
    );
    const cartao = screen.getByRole('article', { name: 'Caixa nos próximos dias' });
    expect(cartao).toHaveClass('vd-card', 'vgx-jn');
    expect(cartao.querySelector('.vgx-jn-fim')).toHaveTextContent('Caixa até 19/10R$ 700 mil');
    // a faixa conta o status que veio no cartão
    expect(screen.getByTestId('contagem-status')).toHaveTextContent('1 atenção');
  });

  it('Estoque como o back manda: kpi sem minigráfico nem explicação, sem indicadores e o par com um bloco só', () => {
    const estoque: Secao = {
      id: 'estoque',
      titulo: 'Estoque',
      modulo: 'Distribuidora',
      escopo: 'Conta só a Distribuidora',
      resumo: 'Estoque no ideal em 09/12.',
      kpis: [
        {
          rotulo: 'Valor em estoque',
          valor: { valor: 4500000, unidade: 'brl', compacto: false },
          curto: 'ideal R$ 3,35 mi',
          status: 'atencao',
          telaDestino: 'estoque',
        },
      ],
      indicadores: [],
      cartoes: [
        {
          tipo: 'vgx-par',
          id: 'estoque-par',
          titulo: 'Estoque real × ideal e saúde do estoque',
          telaDestino: 'estoque',
          proporcao: 'minmax(0, 7fr) minmax(0, 5fr)',
          blocos: [
            {
              tipo: 'saude',
              titulo: 'Saúde do estoque',
              explicacao: 'Como o estoque se divide.',
              linhas: [
                {
                  rotulo: 'Em valor',
                  unidade: 'brl',
                  totalTexto: 'R$ 4,50 mi',
                  partes: [
                    { nome: 'Em excesso', valor: 2700000, percentual: 60, texto: 'R$ 2,70 mi' },
                    { nome: 'Abaixo do ideal', valor: 1800000, percentual: 40, texto: 'R$ 1,80 mi' },
                  ],
                },
              ],
            },
          ],
        },
      ],
    };
    render(
      <MemoryRouter>
        <SecaoVisaoGeral secao={estoque} periodos={[]} soLeitura />
      </MemoryRouter>,
    );
    const kpi = screen.getByText('Valor em estoque').closest('.vgx-tile')!;
    expect(kpi.querySelector('.vgx-t-g')).toBeNull();
    expect(kpi).not.toHaveClass('vgx-click');
    // um bloco só: a largura toda, sem a proporção de dois
    const par = screen.getByRole('article', { name: 'Estoque real × ideal e saúde do estoque' });
    expect(par).toHaveClass('um');
    expect(par.style.getPropertyValue('--vgx-par-cols')).toBe('');
  });
});

describe('seção Compras como a API manda sem dado', () => {
  it('mês fechado e nenhum produto a comprar: sem projeção, e o bloco de compras na largura toda', () => {
    const compras = structuredClone(
      (fixture as unknown as { secoes: Secao[] }).secoes.find((s) => s.id === 'compras')!,
    );
    const par = compras.cartoes[0] as CartaoVgxPar;
    // a API: `parcial: false` e `projetado: null` com o mês fechado; sem o bloco `sugestao` e sem `proporcao`
    compras.cartoes[0] = {
      ...par,
      proporcao: null,
      blocos: par.blocos
        .filter((b) => b.tipo === 'compras-mes')
        .map((b) => ({ ...b, parcial: false, projetado: null, rotuloParcial: 'setembro de 2026' })),
    };
    const { container } = render(
      <MemoryRouter>
        <SecaoVisaoGeral secao={compras} periodos={[]} soLeitura />
      </MemoryRouter>,
    );
    const cartao = screen.getByRole('article', { name: par.titulo });
    expect(cartao).toHaveClass('um');
    expect(cartao).not.toHaveTextContent('Projeção');
    expect(cartao).toHaveTextContent('Mediana');
    expect(container.querySelector('.vgx-cm-p')).toBeNull();
    expect(container.querySelector('.vgx-sg')).toBeNull();
  });
});

describe('sugestão de compra', () => {
  it('o traço do mínimo é o da linha, quando vem; sem ele, o do bloco', () => {
    const linha = {
      motivo: 'Abaixo do mínimo',
      status: 'atencao' as const,
      dias: 3,
      rotuloDias: '3 dias',
      quantidade: '100 kg',
      valor: 'R$ 1 mil',
    };
    const { container } = render(
      <Sugestao
        b={{
          tipo: 'sugestao',
          titulo: 'Sugestão de compra: os mais urgentes',
          explicacao: 'Os mais urgentes.',
          colunas: ['Produto', 'Dias de estoque (traço: mínimo)', 'Comprar'],
          linhas: [
            { ...linha, produto: 'Frango', diasMinimo: 3 },
            { ...linha, produto: 'Linguiça' },
          ],
          diasIdeal: 15,
          diasMinimo: 6,
          resumo: [],
        }}
      />,
    );
    const tracos = [...container.querySelectorAll<HTMLElement>('.vgx-sg-tr i')].map((i) => i.style.left);
    expect(tracos).toEqual(['20%', '40%']);
  });
});
