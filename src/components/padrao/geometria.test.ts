import { describe, expect, it } from 'vitest';
import { afastar, caminhoSuave, centrado, empilhar, espalhar, pontosDe } from './geometria';

describe('centrado', () => {
  it('no meio do gráfico, centra no ponto', () => {
    expect(centrado(100, 'out-26', 300)).toEqual({ x: 100, textAnchor: 'middle' });
  });

  it('perto da borda direita, alinha à direita sem sair do gráfico', () => {
    // "out-26 proj." tem 12 letras: meia largura de 38,4 px
    expect(centrado(280, 'out-26 proj.', 300)).toEqual({ x: 300, textAnchor: 'end' });
  });

  it('perto da borda esquerda, alinha à esquerda', () => {
    expect(centrado(5, 'mai-26', 300)).toEqual({ x: 0, textAnchor: 'start' });
  });

  it('a largura por letra muda o ponto de virada', () => {
    expect(centrado(20, 'abcd', 300, 5).textAnchor).toBe('middle');
    expect(centrado(20, 'abcd', 300, 12).textAnchor).toBe('start');
  });
});

describe('espalhar', () => {
  it('rótulos já afastados ficam nas âncoras', () => {
    const itens = espalhar([{ y: 40 }, { y: 120 }], 36, 0, 300);
    expect(itens.map((i) => i.pos)).toEqual([40, 120]);
  });

  it('rótulos encostados se afastam pelo vão, com a média no lugar', () => {
    const itens = espalhar([{ y: 100 }, { y: 110 }], 36, 0, 300);
    const [a, b] = itens.map((i) => i.pos);
    expect(b! - a!).toBe(36);
    // a média das posições continua a das âncoras (105)
    expect((a! + b!) / 2).toBe(105);
  });

  it('mantém a ordem em que veio, mesmo fora de ordem', () => {
    const itens = espalhar([{ y: 200 }, { y: 10 }], 36, 0, 300);
    expect(itens[0]!.y).toBe(200);
    expect(itens[0]!.pos).toBeGreaterThan(itens[1]!.pos);
  });

  it('não passa do topo nem da base', () => {
    const topo = espalhar([{ y: 0 }, { y: 2 }, { y: 4 }], 36, 10, 300);
    expect(Math.min(...topo.map((i) => i.pos))).toBe(10);
    const base = espalhar([{ y: 296 }, { y: 298 }, { y: 300 }], 36, 0, 290);
    expect(Math.max(...base.map((i) => i.pos))).toBe(290);
  });

  it('lista vazia não quebra', () => {
    expect(espalhar([], 36, 0, 100)).toEqual([]);
  });
});

describe('afastar', () => {
  it('empurra para baixo quem fica a menos do vão do anterior', () => {
    const itens = afastar([{ y: 50 }, { y: 40 }, { y: 100 }], 14);
    expect(itens.map((i) => i.y)).toEqual([54, 40, 100]);
  });

  it('em cadeia: cada um a pelo menos o vão do anterior', () => {
    const itens = afastar([{ y: 10 }, { y: 12 }, { y: 14 }]);
    expect(itens.map((i) => i.y)).toEqual([10, 24, 38]);
  });
});

describe('caminhoSuave', () => {
  it('com menos de dois pontos, não há caminho', () => {
    expect(caminhoSuave([[0, 0]])).toBe('');
  });

  it('trecho plano continua plano (as alças ficam na mesma altura)', () => {
    expect(
      caminhoSuave([
        [0, 50],
        [30, 50],
      ]),
    ).toBe('M0.0,50.0C10.0,50.0 20.0,50.0 30.0,50.0');
  });

  it('começa no primeiro ponto e termina no último', () => {
    const d = caminhoSuave([
      [0, 100],
      [10, 80],
      [20, 80],
      [30, 20],
    ]);
    expect(d.startsWith('M0.0,100.0')).toBe(true);
    expect(d.endsWith(' 30.0,20.0')).toBe(true);
  });
});

describe('pontosDe', () => {
  it('monta os pontos do polyline com uma casa', () => {
    expect(
      pontosDe([
        [1, 2],
        [3.25, 4],
      ]),
    ).toBe('1.0,2.0 3.3,4.0');
  });
});

describe('empilhar', () => {
  it('cada degrau começa onde o anterior terminou; o saldo e o fim vão do zero', () => {
    const passos = [
      { v: 1420, tipo: 'base' },
      { v: 5260, tipo: 'entra' },
      { v: -3660, tipo: 'sai' },
      { v: 3020, tipo: 'fim' },
    ];
    const barras = empilhar(passos, (p) => p.tipo === 'base' || p.tipo === 'fim');
    expect(barras.map((b) => [b.de, b.ate])).toEqual([
      [0, 1420],
      [1420, 6680],
      [6680, 3020],
      [0, 3020],
    ]);
  });

  it('sem saldo, a primeira barra começa no zero', () => {
    const barras = empilhar([{ v: 10 }, { v: -4 }], () => false);
    expect(barras.map((b) => [b.de, b.ate])).toEqual([
      [0, 10],
      [10, 6],
    ]);
  });
});
