import { describe, expect, it } from 'vitest';
import { fixturesPainel } from '../api/mockClient';
import type { CartaoBcg, PontoBcg } from '../contracts/painel';
import { formatarEixo } from './escala';
import { geometriaBcg } from './geometriaBcg';

const cartao = fixturesPainel.estoque.cartoes.find((c) => c.tipo === 'bcg') as CartaoBcg;
const LARGURAS = [310, 325, 720, 1160];

const ponto = (x: number, y: number, tamanho = 1000): PontoBcg => ({
  ...cartao.pontos[0]!,
  id: `${x}/${y}`,
  nome: `Ponto ${x}`,
  x,
  y,
  tamanho,
});
/** O dianteiro que achatava a matriz: vinte vezes o volume dos outros. */
const comExtremo = [...cartao.pontos, ponto(1_400_000, 9, 20_000_000)];

const desenhar = (pontos: PontoBcg[], largura = 720, mudar: Partial<CartaoBcg> = {}) =>
  geometriaBcg({ ...cartao, ...mudar }, pontos, false, largura);
type Geometria = ReturnType<typeof desenhar>;

function esperarQuadrantesIguais({ P, W, H, xm, ym }: Geometria) {
  expect(xm - P.l).toBeCloseTo(W - P.r - xm);
  expect(ym - P.t).toBeCloseTo(H - P.b - ym);
}
function esperarDentro({ P, W, H, bolhas }: Geometria) {
  for (const b of bolhas) {
    expect(b.x - b.r).toBeGreaterThanOrEqual(P.l);
    expect(b.x + b.r).toBeLessThanOrEqual(W - P.r);
    expect(b.y - b.r).toBeGreaterThanOrEqual(P.t);
    expect(b.y + b.r).toBeLessThanOrEqual(H - P.b);
  }
}
/** Os números de cada eixo não se encostam, na ordem, e o do eixo X não sai do gráfico. */
function esperarMarcasLegiveis({ W, X, Y, xt, yt }: Geometria, c: CartaoBcg = cartao) {
  const fx = formatarEixo(c.eixoX);
  const caixas = xt.map((t) => ({ esq: X(t) - fx(t).length * 3.1, dir: X(t) + fx(t).length * 3.1 }));
  caixas.forEach((k, i) => {
    expect(k.esq).toBeGreaterThanOrEqual(0);
    expect(k.dir).toBeLessThanOrEqual(W);
    if (i > 0) expect(k.esq - caixas[i - 1]!.dir).toBeGreaterThanOrEqual(9.9);
  });
  yt.forEach((t, i) => {
    if (i > 0) expect(Y(yt[i - 1]!) - Y(t)).toBeGreaterThanOrEqual(20);
  });
}

describe('geometria da Matriz BCG', () => {
  it.each(LARGURAS)('com %i px: quadrantes iguais e tudo dentro, com e sem um ponto extremo', (largura) => {
    for (const pontos of [cartao.pontos, comExtremo]) {
      const g = desenhar(pontos, largura);
      expect(g.bolhas).toHaveLength(pontos.length);
      esperarQuadrantesIguais(g);
      esperarDentro(g);
      esperarMarcasLegiveis(g);
      expect(g.xt.length).toBeGreaterThanOrEqual(2);
      expect(g.yt.length).toBeGreaterThanOrEqual(3);
    }
  });

  it('o ponto extremo só estica o lado dele', () => {
    const [sem, com] = [desenhar(cartao.pontos), desenhar(comExtremo)];
    const { valor } = cartao.corteX;
    cartao.pontos.forEach((p, i) => {
      if (p.x < valor) expect(com.bolhas[i]!.x).toBeCloseTo(sem.bolhas[i]!.x);
      else expect(com.bolhas[i]!.x).toBeLessThan(sem.bolhas[i]!.x);
    });
  });

  it('cada bolha fica no quadrante da API', () => {
    const { bolhas, xm, ym } = desenhar(comExtremo);
    cartao.pontos.forEach((p, i) => {
      const { x, y } = bolhas[i]!;
      const lado = x > xm ? ['vaca-leiteira', 'estrela'] : ['abacaxi', 'interrogacao'];
      expect(lado[y < ym ? 1 : 0]).toBe(p.quadrante);
    });
  });

  it('ao filtrar, cada lado aproxima dos pontos que ficaram', () => {
    const poucos = cartao.pontos.filter((p) => p.id !== cartao.pontos[2]!.id && p.x < 60_000 && p.y < 15);
    const [antes, depois] = [desenhar(comExtremo), desenhar(poucos)];
    esperarQuadrantesIguais(depois);
    esperarDentro(depois);
    const v = cartao.corteX.valor + 10_000;
    expect(depois.X(v) - depois.xm).toBeGreaterThan((antes.X(v) - antes.xm) * 5);
    const m = cartao.corteY.valor + 3;
    expect(depois.ym - depois.Y(m)).toBeGreaterThan(antes.ym - antes.Y(m));
  });

  it.each([
    ['só um lado de cada eixo', [ponto(40_000, 12), ponto(60_000, 9)]],
    ['um ponto só', [ponto(3_000, 2)]],
    ['um ponto em cima dos dois cortes', [ponto(cartao.corteX.valor, cartao.corteY.valor)]],
    ['um ponto em cima de um corte', [ponto(cartao.corteX.valor, 12), ponto(9_000, 3)]],
  ])('%s', (_, pontos) => {
    for (const largura of LARGURAS) {
      const g = desenhar(pontos, largura);
      esperarQuadrantesIguais(g);
      esperarDentro(g);
      esperarMarcasLegiveis(g);
      // o volume e a margem não têm marca abaixo de zero
      for (const t of [...g.xt, ...g.yt]) expect(t).toBeGreaterThanOrEqual(0);
      pontos.forEach((p, i) => {
        if (p.x === cartao.corteX.valor) expect(g.bolhas[i]!.x).toBeCloseTo(g.xm);
        if (p.y === cartao.corteY.valor) expect(g.bolhas[i]!.y).toBeCloseTo(g.ym);
      });
    }
  });

  it('um ponto colado no corte fica perto dele, não na borda', () => {
    const { bolhas, xm, W, P } = desenhar([ponto(cartao.corteX.valor * 1.01, 9)]);
    expect(bolhas[0]!.x).toBeGreaterThan(xm);
    expect(bolhas[0]!.x - xm).toBeLessThan((W - P.r - xm) / 4);
  });

  it('margem negativa e corte em zero: dentro da área, com marcas dos dois lados', () => {
    const pontos = [ponto(5_000, -14, 90_000), ponto(50_000, -2), ponto(30_000, 6), ponto(12_000, 1)];
    for (const valor of [-1, 0, 3]) {
      for (const largura of LARGURAS) {
        const g = desenhar(pontos, largura, { corteY: { valor, rotulo: 'média' } });
        esperarQuadrantesIguais(g);
        esperarDentro(g);
        esperarMarcasLegiveis(g);
        expect(g.yt.some((t) => t < valor)).toBe(true);
        expect(g.yt.some((t) => t > valor)).toBe(true);
      }
    }
  });

  it('o rótulo da média do eixo Y foge da bolha encostada na ponta da linha', () => {
    const perto = [...cartao.pontos, ponto(100_000, 8, 27_000_000)];
    expect(desenhar(cartao.pontos).mediaY.ancora).toBe('end');
    for (const largura of LARGURAS) {
      const { bolhas, mediaY } = desenhar(perto, largura);
      const c = mediaY.caixa;
      for (const b of bolhas) {
        const px = Math.max(c.x, Math.min(b.x, c.x + c.w));
        const py = Math.max(c.y, Math.min(b.y, c.y + c.h));
        expect(Math.hypot(px - b.x, py - b.y)).toBeGreaterThanOrEqual(b.r);
      }
    }
  });

  it.each(LARGURAS)('com %i px: nenhuma bolha nem nome cobre o nome de um quadrante', (largura) => {
    const g = desenhar(comExtremo, largura);
    for (const { caixa: c, direita } of g.cantos) {
      // o ícone e o nome cabem no quadrante
      if (direita) expect(c.x).toBeGreaterThan(g.xm);
      else expect(c.x + c.w).toBeLessThan(g.xm);
      for (const b of g.bolhas) {
        const px = Math.max(c.x, Math.min(b.x, c.x + c.w));
        const py = Math.max(c.y, Math.min(b.y, c.y + c.h));
        expect(Math.hypot(px - b.x, py - b.y)).toBeGreaterThanOrEqual(b.r);
      }
      for (const { caixa: r } of g.rotulos)
        expect(r.x + r.w <= c.x || c.x + c.w <= r.x || r.y + r.h <= c.y || c.y + c.h <= r.y).toBe(true);
    }
  });
});
