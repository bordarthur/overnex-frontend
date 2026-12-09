import { fireEvent, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { criarMockClient, fixturesPainel } from '../../../api/mockClient';
import type { CartaoDestinos, CartaoPonte } from '../../../contracts/fluxoCaixa';
import type { Cartao, CartaoOrigemProjecao, PainelPayload } from '../../../contracts/painel';
import type { ItemVgx } from '../../../contracts/padrao';
import { MENOS } from '../../../format';
import { renderizarApp } from '../../../test/renderizar';

const cartao = (titulo: string) => screen.getByRole('article', { name: new RegExp(`^${titulo}`) });
const base = fixturesPainel['fluxo-caixa'];
const porId = (id: string) => base.cartoes.find((c) => c.id === id) as Cartao;

function abrir(painel: Partial<PainelPayload> = {}) {
  const fluxo: PainelPayload = { ...base, ...painel };
  renderizarApp(
    '/demo/fluxo-caixa',
    undefined,
    criarMockClient({ atrasoMs: 0, paineis: { ...fixturesPainel, 'fluxo-caixa': fluxo } }),
  );
}

describe('Fluxo de caixa no padrão M3.9.2', () => {
  it('topo: quatro cartões pequenos com minigráfico e a linha de cinco números', async () => {
    abrir();
    const variacao = await screen.findByRole('button', { name: /^Variação do caixa/ });
    expect(variacao).toHaveClass('vgx-tile', 'st-crit');
    const topo = variacao.closest('.vgx-grid') as HTMLElement;
    expect(
      [...topo.querySelectorAll('.vgx-tile')].map((t) => t.querySelector('.vgx-t-l')?.textContent),
    ).toEqual(['Saldo inicial', 'Saldo final de setembro', 'Variação do caixa', 'Geração operacional (FCO)']);
    expect(topo.querySelectorAll('svg').length).toBeGreaterThanOrEqual(4);
    expect(document.querySelector('.tela-compacta')).not.toBeNull();
    const linha = document.querySelector('.vgx-linha') as HTMLElement;
    expect(linha.querySelectorAll('.vgx-li')).toHaveLength(5);
    expect(linha).toHaveTextContent('Entradas operacionaisR$ 6,41 miSetembro');

    // o cartão abre a caixa com a explicação da API e o gráfico de 6 meses
    fireEvent.click(variacao);
    expect(await screen.findByText(/Quanto o caixa mudou no mês/)).toBeInTheDocument();
  });

  it('o aviso fica embaixo dos cartões, e os cartões vêm em pares de metades iguais', async () => {
    abrir();
    await screen.findByRole('article', { name: /^Fluxo de caixa realizado/ });
    const painel = document.querySelector('.fc-painel') as HTMLElement;
    const aviso = screen.getByText(/Caixa realizado, pela data de compensação/).closest('.banner');
    expect(painel.nextElementSibling).toBe(aviso);
    const pares = [...painel.querySelectorAll(':scope > .fc-par')].map((p) =>
      [...p.querySelectorAll(':scope > article')].map((a) => a.getAttribute('data-cartao')),
    );
    expect(pares).toEqual([
      ['origem-projecao', 'semana-a-semana'],
      ['pago-lancado', 'para-onde-vai'],
      ['saldo-cascata', 'geracao-caixa'],
    ]);
    // todos com o cabeçalho do padrão novo
    expect(painel.querySelectorAll('article.vd-card')).toHaveLength(9);
  });

  it('saldo projetado: a linha azul tracejada, sem área, com o ponto vazado', async () => {
    abrir();
    const saldo = await screen.findByRole('article', { name: /^Saldo projetado/ });
    expect(saldo.querySelector('path.ln.l-proj')).not.toBeNull();
    expect(saldo.querySelector('path.area')).toBeNull();
    expect(saldo.querySelector('circle.mk.mk-proj')).not.toBeNull();
  });

  it('para onde vai: total previsto, barras na parte que veio da API e a dica pronta', async () => {
    abrir();
    const destinos = await screen.findByRole('article', { name: /^Para onde vai o caixa/ });
    expect(destinos.querySelector('.fc-total')).toHaveTextContent('Total previsto R$ 6.500.000');
    const barras = [...destinos.querySelectorAll<HTMLElement>('.fc-trilho i')].map((i) => i.style.width);
    expect(barras[0]).toBe('64%');
    const fornecedores = within(destinos).getAllByRole('listitem')[0]!;
    expect(fornecedores).toHaveAttribute('aria-label', 'R$ 4.160.000 · 64% das saídas previstas');
    fireEvent.mouseMove(fornecedores, { clientX: 10, clientY: 10 });
    expect(document.querySelector('.tip.vgx-dica.on')).toHaveTextContent('64% das saídas previstas');
    fireEvent.mouseLeave(fornecedores);
    expect(document.querySelector('.tip.vgx-dica.on')).toBeNull();
  });

  it('do saldo inicial ao saldo final: a ponte com os valores cheios e a escala a partir do piso', async () => {
    abrir();
    const ponte = await screen.findByRole('article', { name: /^Do saldo inicial ao saldo final/ });
    const passos = [...ponte.querySelectorAll('.fc-ponte li')];
    expect(passos.map((p) => p.querySelector('.fc-passo')?.textContent)).toEqual([
      'Saldo inicialR$ 1.618.000',
      'OperaçãoR$ 30.000',
      `Financiamentos${MENOS}R$ 120.000`,
      `Investimentos${MENOS}R$ 48.000`,
      `Sem classificação${MENOS}R$ 6.000`,
      'Saldo finalR$ 1.474.000',
    ]);
    // o saldo inicial começa no piso (esquerda 0) e vai até o maior valor da escala
    const total = passos[0]!.querySelector('i') as HTMLElement;
    expect(total).toHaveClass('total');
    expect(total.style.left).toBe('0%');
    expect(passos[1]!.querySelector('i')).toHaveClass('positivo');
    expect(passos[2]!).toHaveAttribute('aria-label', `Financiamentos: R$ 1.648.000 → R$ 1.528.000`);
    expect(ponte).toHaveTextContent('Escala a partir de R$ 1,3 mi');
  });

  it('de onde vem a projeção: as partes da barra abrem a dica pronta', async () => {
    abrir();
    const origem = await screen.findByRole('article', { name: /^De onde vem a projeção/ });
    const barra = within(origem).getByRole('group', { name: /Lançado: 36%/ });
    const parte = barra.querySelector('.origem-parte.lancado') as HTMLElement;
    expect(parte).toHaveAttribute('tabindex', '0');
    fireEvent.focus(parte);
    expect(document.querySelector('.tip.vgx-dica.on')).toHaveTextContent(
      'Lançado · R$ 9,33 mi · 36,1% do movimento em 60 dias',
    );
  });

  it('resposta enxuta: sem aviso, sem provisões, sem tendência, sem total, sem piso e sem dica', async () => {
    const destinos = porId('para-onde-vai') as CartaoDestinos;
    const ponte = porId('saldo-cascata') as CartaoPonte;
    const origem = porId('origem-projecao') as CartaoOrigemProjecao;
    const semTendencia = (i: ItemVgx) => ({ ...i, tendencia: null });
    abrir({
      aviso: undefined,
      destaques: (base.destaques as ItemVgx[]).map(semTendencia),
      apoios: (base.apoios as ItemVgx[]).map(semTendencia),
      cartoes: base.cartoes
        .filter((c) => c.id !== 'provisoes' && c.id !== 'saldo-projetado')
        .map((c) => {
          if (c.id === destinos.id)
            return { ...destinos, total: null, itens: destinos.itens.map((i) => ({ ...i, dica: null })) };
          if (c.id === ponte.id) return { ...ponte, piso: null, nota: undefined };
          if (c.id === origem.id)
            return { ...origem, barra: origem.barra.map((b) => ({ ...b, dica: null })) };
          return c;
        }),
    });
    const cartaoDestinos = await screen.findByRole('article', { name: /^Para onde vai o caixa/ });
    expect(screen.queryByText(/Caixa realizado, pela data de compensação/)).toBeNull();
    expect(screen.queryByRole('article', { name: /^Provisões/ })).toBeNull();
    expect(cartaoDestinos.querySelector('.fc-total')).toBeNull();
    expect(cartaoDestinos.querySelector('li[tabindex]')).toBeNull();
    // sem piso, a escala começa no zero: o saldo inicial vai de 0 a 1.618.000 de 1.648.000
    const inicial = cartao('Do saldo inicial').querySelector('.fc-ponte li i') as HTMLElement;
    expect(parseFloat(inicial.style.width)).toBeCloseTo((1618000 / 1648000) * 100, 3);
    // sem dica, a barra da origem volta a ser uma imagem só, sem partes focáveis
    const barra = within(cartao('De onde vem a projeção')).getByRole('img', { name: /Lançado: 36%/ });
    expect(barra.querySelector('[tabindex]')).toBeNull();
    // sem tendência, o cartão pequeno fica sem minigráfico
    const topo = screen.getByRole('button', { name: /^Saldo inicial/ });
    expect(topo.querySelector('svg')).toBeNull();
    // os pares continuam pela largura
    expect(document.querySelectorAll('.fc-painel > .fc-par')).toHaveLength(3);
  });
});
