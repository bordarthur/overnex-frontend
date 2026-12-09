import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { criarMockClient, fixturesPainel } from '../../api/mockClient';
import type { ItemVgx } from '../../contracts/padrao';
import type { PainelPayload } from '../../contracts/painel';
import type { CartaoRpCascata } from '../../contracts/receberPagar';
import { renderizarApp } from '../../test/renderizar';

const tendencia = {
  rotulos: ['mai-26', 'jun-26', 'jul-26', 'ago-26', 'set-26', 'out-26'],
  real: [34.2, 34, 33.9, 33.7, 33.5, 33.3],
  referencia: [34.1, 34.1, 34.1, 34.1, 34.1, 34.1],
  unidade: 'pct' as const,
  casas: 1,
};

const destaques: ItemVgx[] = [
  {
    padrao: 'vgx',
    rotulo: 'Projeção do mês',
    valor: { valor: 6540000, unidade: 'brl', compacto: false },
    curto: 'meta R$ 6,90 mi',
    delta: '−5%',
    deltaRuim: true,
    status: 'atencao',
    explicacao: 'Onde o mês termina no ritmo atual.',
    regra: 'Contra a meta.',
    tendencia: { ...tendencia, unidade: 'brl', real: [6.7e6, 6.6e6, 7.1e6, 6.6e6, 6.9e6, 6.5e6] },
  },
  {
    padrao: 'vgx',
    rotulo: 'Meta do mês',
    valor: { valor: 6900000, unidade: 'brl', compacto: false },
    curto: '31,6% feito · faltam R$ 4,72 mi',
    explicacao: 'A meta de vendas de outubro.',
    progresso: {
      max: 7590000,
      aria: 'Vendido R$ 2,18 mi; projeção R$ 6,54 mi; meta R$ 6,90 mi',
      trechos: [
        { estilo: 'real', de: 0, ate: 2180000, rotulo: 'Vendido R$ 2,18 mi' },
        { estilo: 'proj', de: 2180000, ate: 6540000, rotulo: 'Projeção R$ 6,54 mi' },
      ],
      marcas: [{ valor: 6900000, rotulo: 'Meta' }],
    },
  },
];

const apoios: ItemVgx[] = [
  {
    padrao: 'vgx',
    rotulo: 'Margem bruta',
    valor: { valor: 33.3, unidade: 'pct', casas: 1 },
    status: 'atencao',
    delta: '−0,8 p.p.',
    deltaRuim: true,
    curto: 'orçado 34,1%',
    telaDestino: 'resultado',
    explicacao: 'Quanto sobra de cada R$ 100 vendidos.',
    tendencia,
  },
];

const cascata: CartaoRpCascata = {
  tipo: 'rp-cascata',
  id: 'caixa',
  largura: 12,
  titulo: 'Caixa nos próximos dias',
  explicacao: 'Escolha a janela.',
  status: 'saudavel',
  modos: [{ id: 'lancado', rotulo: 'Só o lançado', comFalta: false, comNovas: false, status: 'saudavel' }],
  legenda: { saldo: 'Saldo hoje', receber: 'A receber', pagar: 'A pagar', falta: 'Contas a lançar' },
  saldo: { valor: 1420000, unidade: 'brl', compacto: false },
  minimo: null,
  janelas: [
    {
      titulo: '30 dias',
      ate: 'até 11/11',
      receber: { valor: 5260000, unidade: 'brl' },
      pagar: { valor: 3660000, unidade: 'brl' },
      falta: { valor: 2510000, unidade: 'brl' },
      fim: {
        lancado: {
          valor: { valor: 3020000, unidade: 'brl', compacto: false },
          status: 'saudavel',
          texto: 'caixa no fim',
        },
      },
    },
  ],
};

/** O mock com o painel de Vendas no padrão M3.8 (topo vgx) e um cartão rp- no fim. */
function apiComPadrao() {
  const vendas: PainelPayload = {
    ...fixturesPainel.vendas,
    destaques,
    apoios,
    cartoes: [...fixturesPainel.vendas.cartoes.slice(0, 1), cascata],
  };
  return criarMockClient({ atrasoMs: 0, paineis: { ...fixturesPainel, vendas } });
}

describe('painel com o topo do padrão visual M3.8', () => {
  it('destaques e apoios com padrao vgx: cartões pequenos, linha de números e o topo compacto', async () => {
    renderizarApp('/demo/vendas', undefined, apiComPadrao());
    const projecao = await screen.findByRole('button', { name: /Projeção do mês/ });
    expect(projecao).toHaveClass('vgx-tile', 'st-warn');
    expect(projecao.closest('.vgx-grid')).toHaveClass('vd-topo', 'n-2');
    // a barra de progresso no lugar do minigráfico
    expect(
      within(screen.getByRole('button', { name: /Meta do mês/ })).getByRole('img', {
        name: 'Vendido R$ 2,18 mi; projeção R$ 6,54 mi; meta R$ 6,90 mi',
      }),
    ).toBeInTheDocument();
    const margem = screen.getByRole('button', { name: /Margem bruta/ });
    expect(margem.closest('.vgx-linha')).toHaveClass('vd-linha');
    // os destaques e apoios antigos não aparecem
    expect(document.querySelector('.heroes')).toBeNull();
    expect(document.querySelector('.apoios')).toBeNull();
    // o cabeçalho compacto
    expect(
      screen.getByRole('heading', { level: 1, name: 'Vendas' }).closest('.tela-compacta'),
    ).not.toBeNull();
  });

  it('o número da linha abre a caixa com a regra e o link do painel; Esc fecha', async () => {
    const user = userEvent.setup();
    renderizarApp('/demo/vendas', undefined, apiComPadrao());
    const margem = await screen.findByRole('button', { name: /Margem bruta/ });
    await user.click(margem);
    const caixa = screen.getByRole('region', { name: 'Sobre Margem bruta' });
    expect(within(caixa).getByText('Quanto sobra de cada R$ 100 vendidos.')).toBeInTheDocument();
    expect(within(caixa).getByRole('link', { name: 'Ver painel →' })).toHaveAttribute(
      'href',
      '/demo/resultado',
    );

    // abrir um cartão do topo fecha a da linha: uma por tela
    await user.click(screen.getByRole('button', { name: /Projeção do mês/ }));
    expect(screen.getAllByRole('region', { name: /^Sobre / })).toHaveLength(1);
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('region', { name: /^Sobre / })).toBeNull();
  });

  it('cartão rp- vai para o registro de Receber e pagar (a cascata comum)', async () => {
    renderizarApp('/demo/vendas', undefined, apiComPadrao());
    const caixa = await screen.findByRole('article', { name: 'Caixa nos próximos dias' });
    expect(caixa).toHaveClass('s12', 'rp-cx', 'vgx-jn');
    expect(caixa.querySelector('.vgx-jn-fim')).toHaveTextContent('Caixa até 11/11R$ 3.020.000');
  });

  it('sem padrao vgx, o topo continua o de antes', async () => {
    // todas as telas do mock já estão no padrão novo: o Fluxo de caixa com o topo antigo, só aqui
    const fluxo: PainelPayload = {
      ...fixturesPainel['fluxo-caixa'],
      destaques: [
        {
          rotulo: 'Saldo final de setembro',
          valor: { valor: 1474000, unidade: 'brl' },
          contexto: 'começou em R$ 1,62 mi',
        },
      ],
      apoios: [{ rotulo: 'Sem classificação', valor: { valor: -6000, unidade: 'brl' } }],
    };
    renderizarApp(
      '/demo/fluxo-caixa',
      undefined,
      criarMockClient({ atrasoMs: 0, paineis: { ...fixturesPainel, 'fluxo-caixa': fluxo } }),
    );
    expect((await screen.findAllByText('Saldo final de setembro')).length).toBeGreaterThan(0);
    expect(document.querySelector('.heroes')).not.toBeNull();
    expect(document.querySelector('.tela-compacta')).toBeNull();
    expect(document.querySelector('.vgx-grid')).toBeNull();
  });
});
