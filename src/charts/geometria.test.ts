import { describe, expect, it } from 'vitest';
import {
  longeDaLinha,
  textosSemEncostar,
  ticksLegiveis,
  yDoRotuloFim,
  anguloPonteiro,
  dentroDaLargura,
  dominioComTicks,
  passoDosRotulos,
  quebrarRotulo,
  ticksRedondos,
  topoDoCaminho,
} from './geometria';

describe('topoDoCaminho', () => {
  // y para baixo, como no SVG: o topo é o menor y
  const linha: [number, number][] = [
    [0, 100],
    [10, 100],
    [20, 140],
    [30, 60],
    [40, 80],
  ];

  it('pega o ponto mais alto da linha dentro do trecho', () => {
    expect(topoDoCaminho(linha, 0, 40)).toBe(60);
    expect(topoDoCaminho(linha, 0, 20)).toBe(100);
  });

  it('conta onde a linha cruza as bordas do trecho', () => {
    // entre x=20 (y 140) e x=30 (y 60), em x=25 a linha está em y 100
    expect(topoDoCaminho(linha, 12, 25)).toBe(100);
    // trecho no meio de um segmento, sem nenhum ponto dentro
    expect(topoDoCaminho(linha, 22, 24)).toBeCloseTo(108);
  });

  it('sem linha no trecho, null', () => {
    expect(topoDoCaminho(linha, 50, 60)).toBeNull();
    expect(topoDoCaminho([], 0, 10)).toBeNull();
  });
});

describe('anguloPonteiro', () => {
  it('vai de 0° no mínimo a 180° no máximo', () => {
    expect(anguloPonteiro(80, 80, 110)).toBe(0);
    expect(anguloPonteiro(110, 80, 110)).toBe(180);
    expect(anguloPonteiro(95, 80, 110)).toBe(90);
  });

  it('prende valores fora da escala nas pontas', () => {
    expect(anguloPonteiro(50, 80, 110)).toBe(0);
    expect(anguloPonteiro(200, 80, 110)).toBe(180);
    expect(anguloPonteiro(-1, 0, 3.5)).toBe(0);
  });

  it('escala sem largura não quebra', () => {
    expect(anguloPonteiro(5, 10, 10)).toBe(0);
  });
});

describe('passoDosRotulos', () => {
  const meses = ['out', 'nov', 'dez', 'jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set'];
  const comAno = meses.map((m, i) => `${m}-${i < 3 ? 25 : 26}`);

  it('rótulo curto com espaço: mostra todos', () => {
    expect(passoDosRotulos(meses, 330, { minimo: 26 })).toBe(1);
  });

  it('o mesmo espaço com "out-25": mostra um sim, um não', () => {
    expect(passoDosRotulos(comAno, 330, { minimo: 26 })).toBe(2);
  });

  it('o espaçamento mínimo do gráfico continua valendo para rótulos curtos', () => {
    expect(passoDosRotulos(meses, 330, { minimo: 52 })).toBe(2);
  });
});

describe('ticksRedondos', () => {
  it('gera passos redondos', () => {
    expect(ticksRedondos(0, 8, 4)).toEqual([0, 2, 4, 6, 8]);
  });
});

describe('quebrarRotulo', () => {
  it('divide no meio das palavras; uma palavra só fica numa linha', () => {
    expect(quebrarRotulo('Custo da mercadoria')).toEqual(['Custo da', 'mercadoria']);
    expect(quebrarRotulo('Despesas variáveis')).toEqual(['Despesas', 'variáveis']);
    expect(quebrarRotulo('EBITDA')).toEqual(['EBITDA', '']);
  });
});

describe('dominioComTicks', () => {
  it('põe a folga, e os ticks redondos ficam dentro do domínio', () => {
    // 0 a 100, com 10% em cima: até 110; os ticks, de 0 a 100
    const { lo, hi, ticks } = dominioComTicks([0, 40, 100], { abaixo: 0, acima: 0.1 });
    expect(lo).toBe(0);
    expect(hi).toBeCloseTo(110);
    expect(ticks[0]).toBe(0);
    expect(ticks.every((t) => t >= lo && t <= hi)).toBe(true);
  });

  it('o piso desce o domínio antes da folga (o zero de quem nunca é negativo)', () => {
    const semPiso = dominioComTicks([50, 60], { abaixo: 0, acima: 0 });
    const comPiso = dominioComTicks([50, 60], { abaixo: 0, acima: 0, piso: 0 });
    expect(semPiso.lo).toBeGreaterThan(0);
    expect(comPiso.lo).toBe(0);
  });

  it('valores iguais não dão domínio vazio', () => {
    const { lo, hi } = dominioComTicks([5, 5], { abaixo: 0.1, acima: 0.1 });
    expect(hi).toBeGreaterThan(lo);
  });
});

describe('dentroDaLargura', () => {
  it('centra o texto longe da borda e encosta nela por dentro quando sairia', () => {
    expect(dentroDaLargura(100, 'out-25', 300)).toEqual({ x: 100, ancora: 'middle' });
    // "out-25" tem cerca de 37 px: centrado em 10, sairia pela esquerda
    expect(dentroDaLargura(10, 'out-25', 300)).toEqual({ x: 1, ancora: 'start' });
    expect(dentroDaLargura(290, 'out-25', 300)).toEqual({ x: 299, ancora: 'end' });
  });
});

describe('textosSemEncostar', () => {
  const linha = (n: number, passo: number, y = 50) =>
    Array.from({ length: n }, (_, i) => ({ x: i * passo, y, texto: '18,8 mi' }));

  it('com espaço, mostra todos', () => {
    expect(textosSemEncostar(linha(6, 60))).toEqual(Array(6).fill(true));
  });

  it('apertados na mesma altura, um sim, um não, com o último sempre', () => {
    expect(textosSemEncostar(linha(5, 30))).toEqual([true, false, true, false, true]);
  });

  it('em alturas bem diferentes, os vizinhos ficam os dois', () => {
    const t = [
      { x: 0, y: 20, texto: '18,8 mi' },
      { x: 30, y: 80, texto: '18,8 mi' },
    ];
    expect(textosSemEncostar(t)).toEqual([true, true]);
  });

  it('texto vazio não entra nem tira o lugar de outro', () => {
    const t = [
      { x: 0, y: 50, texto: '18,8 mi' },
      { x: 20, y: 50, texto: '' },
    ];
    expect(textosSemEncostar(t)).toEqual([true, false]);
  });
});

describe('ticksLegiveis', () => {
  const umaCasa = (v: number) => v.toFixed(1).replace('.', ',');

  it('com uma casa, não repete o rótulo (1,8 e 1,9 uma vez cada)', () => {
    const ticks = ticksLegiveis(1.74, 1.93, 3, umaCasa);
    const rotulos = ticks.map(umaCasa);
    expect(rotulos).toEqual(['1,8', '1,9']);
  });

  it('com espaço, dá os mesmos ticks de sempre', () => {
    expect(ticksLegiveis(0, 100, 3, (v) => String(Math.round(v)))).toEqual(
      ticksRedondos(0, 100, 3).filter((t) => t > 0 && t < 100),
    );
  });

  it('amplitude menor que a casa mostrada: um rótulo só', () => {
    expect(ticksLegiveis(1.801, 1.809, 3, umaCasa).length).toBeLessThanOrEqual(1);
  });
});

describe('longeDaLinha', () => {
  it('sem linha no caminho, fica onde estava', () => {
    expect(longeDaLinha(100, 50, true)).toBe(100);
    expect(longeDaLinha(100, null, false)).toBe(100);
  });

  it('linha atravessando o texto de baixo: ele desce para depois dela', () => {
    expect(longeDaLinha(100, 95, true)).toBe(110);
  });

  it('linha atravessando o texto de cima: ele sobe para antes dela', () => {
    expect(longeDaLinha(100, 95, false)).toBe(90);
  });
});

describe('yDoRotuloFim', () => {
  const limite = { topo: 0, base: 300 };

  it('sem o número do último ponto ao lado, fica na altura da linha', () => {
    expect(yDoRotuloFim(150, null, limite)).toBe(147);
  });

  it('encostando no número do último ponto, sai para o lado da linha', () => {
    // a linha está abaixo do número: o rótulo vai para baixo dele
    const yb = yDoRotuloFim(152, { topo: 140, base: 153 }, limite);
    expect(yb - 11).toBeGreaterThanOrEqual(153 + 4);
    // a linha está acima: vai para cima
    const yc = yDoRotuloFim(141, { topo: 140, base: 153 }, limite);
    expect(yc + 20).toBeLessThanOrEqual(140 - 4);
  });

  it('sem espaço do lado da linha, vai para o outro', () => {
    const yb = yDoRotuloFim(290, { topo: 280, base: 293 }, limite);
    expect(yb + 20).toBeLessThanOrEqual(280 - 4);
  });
});
