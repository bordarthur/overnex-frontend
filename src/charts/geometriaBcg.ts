// Geometria da Matriz BCG (sem React): os cortes no meio do desenho, com uma escala linear de cada
// lado deles. Os quatro quadrantes têm sempre o mesmo tamanho, e um ponto muito grande só estica o lado dele.

import type { CartaoBcg, IdQuadranteBcg, PontoBcg } from '../contracts/painel';
import { formatarEixo } from './escala';
import { ticksRedondos } from './geometria';
import { larguraDoNome, posicionarRotulos, type Bolha, type Caixa } from './rotulosPontos';

export type CartaoMatriz = Pick<CartaoBcg, 'eixoX' | 'eixoY' | 'corteX' | 'corteY' | 'quadrantes'>;

// onde fica cada quadrante: Interrogação em cima à esquerda, Estrela em cima à direita
const CANTOS: Record<IdQuadranteBcg, { direita: boolean; cima: boolean }> = {
  interrogacao: { direita: false, cima: true },
  estrela: { direita: true, cima: true },
  abacaxi: { direita: false, cima: false },
  'vaca-leiteira': { direita: true, cima: false },
};
export const ICONE = 18;
/** Entre o ícone e o nome do quadrante. */
export const VAO_ICONE = 5;

// entre a bolha mais longe do corte e a borda do desenho
const FOLGA_BORDA = 6;
// o lado mostra pelo menos esta fração do valor do corte: um ponto colado nele não vai parar na borda
const LADO_MINIMO = 0.1;
// a marca de um eixo não fica mais perto do corte do que isto (o corte já tem o rótulo da média)
const VAO_CORTE = 12;

/** Um ponto num eixo: o valor e o raio da bolha dele, em pixels. */
interface NoEixo {
  v: number;
  r: number;
}

interface EscalaDoEixo {
  /** a distância em pixels até o corte: negativa abaixo dele, positiva acima */
  distancia: (v: number) => number;
  /** o valor na borda de baixo e na de cima */
  de: number;
  ate: number;
}

/**
 * A escala de um eixo: `meio` pixels de cada lado do corte. Em cada lado, a bolha que chegaria mais longe
 * encosta na folga da borda (`folga.abaixo` e `folga.acima`). O lado sem pontos repete a escala do outro.
 */
export function escalaDoEixo(
  pontos: NoEixo[],
  corte: number,
  meio: number,
  folga: { abaixo: number; acima: number },
): EscalaDoEixo {
  const minimo = Math.abs(corte) * LADO_MINIMO || 1;
  // pixels por unidade; null: nenhum ponto deste lado (o ponto em cima do corte não conta em nenhum)
  const doLado = (sinal: 1 | -1, borda: number): number | null => {
    const lado = pontos.map((p) => ({ d: sinal * (p.v - corte), r: p.r })).filter((p) => p.d > 0);
    if (lado.length === 0) return null;
    return Math.min((meio - borda) / minimo, ...lado.map((p) => (meio - p.r - borda) / p.d));
  };
  const abaixo = doLado(-1, folga.abaixo);
  const acima = doLado(1, folga.acima);
  const vazio = (meio - Math.max(folga.abaixo, folga.acima)) / minimo;
  const kAcima = acima ?? abaixo ?? vazio;
  const kAbaixo = abaixo ?? acima ?? vazio;
  return {
    distancia: (v) => (v - corte) * (v < corte ? kAbaixo : kAcima),
    de: corte - meio / kAbaixo,
    ate: corte + meio / kAcima,
  };
}

/**
 * As marcas de um eixo, escolhidas em cada lado do corte (o passo de um lado não serve para o outro): em
 * cada lado, a maior quantidade que cabe sem uma encostar na outra. `tamanho`: quanto o rótulo ocupa ao
 * longo do eixo; `cabe`: se a marca pode ficar ali (não passa da borda do gráfico).
 */
function marcasDoEixo(
  { de, ate, distancia }: EscalaDoEixo,
  corte: number,
  opcoes: {
    quantidade: number;
    semNegativos: boolean;
    vao: number;
    tamanho: (t: number) => number;
    cabe?: (t: number) => boolean;
  },
): number[] {
  const { quantidade, semNegativos, vao, tamanho, cabe = () => true } = opcoes;
  const longe = (a: number, b: number) =>
    Math.abs(distancia(a) - distancia(b)) >= (tamanho(a) + tamanho(b)) / 2 + vao;
  const lado = (lo: number, hi: number) => {
    let marcas: number[] = [];
    for (let q = quantidade; q >= 1; q--) {
      marcas = ticksRedondos(lo, hi, q).filter(
        (t) =>
          t >= lo && t <= hi && (!semNegativos || t >= 0) && Math.abs(distancia(t)) >= VAO_CORTE && cabe(t),
      );
      if (marcas.every((t, i) => i === 0 || longe(marcas[i - 1]!, t))) return marcas;
    }
    return marcas.slice(0, 1);
  };
  const abaixo = lado(de, corte);
  const acima = lado(corte, ate);
  // as duas perto do corte, uma de cada lado, também não encostam: sai a mais próxima dele
  while (abaixo.length > 0 && acima.length > 0) {
    const a = abaixo[abaixo.length - 1]!;
    const b = acima[0]!;
    if (longe(a, b)) break;
    if (Math.abs(distancia(a)) < Math.abs(distancia(b))) abaixo.pop();
    else acima.shift();
  }
  return [...abaixo, ...acima];
}

const tocaCaixa = (b: Bolha, c: Caixa) => {
  const px = Math.max(c.x, Math.min(b.x, c.x + c.w));
  const py = Math.max(c.y, Math.min(b.y, c.y + c.h));
  return (px - b.x) ** 2 + (py - b.y) ** 2 < (b.r + 2) ** 2;
};

/** Escalas, marcas, os cantos dos quadrantes, as médias e onde fica o nome de cada bolha. */
export function geometriaBcg(cartao: CartaoMatriz, pontos: PontoBcg[], produtos: boolean, largura: number) {
  const { corteX, corteY, quadrantes } = cartao;
  const W = Math.max(300, largura);
  // no celular, margens mais justas: o ícone e o nome precisam caber em cada quadrante
  const estreito = W < 560;
  const H = estreito ? 380 : 440;
  const fx = formatarEixo(cartao.eixoX);
  const fy = formatarEixo(cartao.eixoY);
  const maior = Math.max(...pontos.map((p) => p.tamanho), 1);
  const raios = pontos.map((p) => 6 + (produtos ? 14 : 19) * Math.sqrt(Math.max(0, p.tamanho) / maior));
  // o que não tem negativo (o volume; a margem, quase sempre) não ganha marca abaixo de zero
  const semNegativos = (corte: number, valores: number[]) => Math.min(corte, ...valores) >= 0;

  const montar = (cima: number, baixo: number) => {
    const t = 18;
    const b = 44;
    const ih = H - t - b;
    const ym = t + ih / 2;
    const escalaY = escalaDoEixo(
      pontos.map((p, i) => ({ v: p.y, r: raios[i]! })),
      corteY.valor,
      ih / 2,
      { abaixo: baixo, acima: cima },
    );
    const yt = marcasDoEixo(escalaY, corteY.valor, {
      quantidade: 3,
      semNegativos: semNegativos(
        corteY.valor,
        pontos.map((p) => p.y),
      ),
      vao: 12,
      tamanho: () => 11,
    });
    // a margem esquerda cabe o maior rótulo do eixo Y ("R$ 15,00", cerca de 6px por letra) sem encostar
    // no título do eixo, que fica de pé junto da borda
    const rotuloY = Math.max(0, ...yt.map((v) => fy(v).length * 6));
    const P = { l: Math.max(52, Math.ceil((estreito ? 28 : 34) + rotuloY)), r: estreito ? 8 : 20, t, b };
    const recuo = estreito ? 8 : 12;
    const iw = W - P.l - P.r;
    const xm = P.l + iw / 2;
    const escalaX = escalaDoEixo(
      pontos.map((p, i) => ({ v: p.x, r: raios[i]! })),
      corteX.valor,
      iw / 2,
      { abaixo: FOLGA_BORDA, acima: FOLGA_BORDA },
    );
    const X = (v: number) => xm + escalaX.distancia(v);
    const Y = (v: number) => ym - escalaY.distancia(v);
    const larguraX = (v: number) => fx(v).length * 6.2;
    const xt = marcasDoEixo(escalaX, corteX.valor, {
      quantidade: 3,
      semNegativos: semNegativos(
        corteX.valor,
        pontos.map((p) => p.x),
      ),
      vao: 10,
      tamanho: larguraX,
      cabe: (v) => X(v) - larguraX(v) / 2 >= 2 && X(v) + larguraX(v) / 2 <= W - 2,
    });
    // nome e ícone de cada quadrante no canto dele; os nomes das bolhas não passam por cima
    const cantos = quadrantes.map((q) => {
      const { direita, cima: emCima } = CANTOS[q.id];
      const x = direita ? W - P.r - recuo : P.l + recuo;
      const y = emCima ? P.t + 12 : P.t + ih - 30;
      const w = ICONE + VAO_ICONE + q.rotulo.length * 6.3;
      const caixa: Caixa = { x: direita ? x - w : x, y, w, h: ICONE };
      return { ...q, x, y, direita, cima: emCima, caixa };
    });
    const bolhas = pontos.map((p, i) => ({ x: X(p.x), y: Y(p.y), r: raios[i]! }));
    return { P, iw, ih, xm, ym, X, Y, xt, yt, cantos, bolhas };
  };

  // a bolha mais alta (ou mais baixa) não cobre o nome do quadrante: a metade dela afasta a borda só o
  // quanto precisa, até caber o nome inteiro entre as duas
  const AFASTAR_ATE = FOLGA_BORDA + 28;
  let cima = FOLGA_BORDA;
  let baixo = FOLGA_BORDA;
  let montado = montar(cima, baixo);
  for (;;) {
    const cobre = (emCima: boolean) =>
      montado.cantos.some((c) => c.cima === emCima && montado.bolhas.some((b) => tocaCaixa(b, c.caixa)));
    const subir = cima < AFASTAR_ATE && cobre(true);
    const descer = baixo < AFASTAR_ATE && cobre(false);
    if (!subir && !descer) break;
    if (subir) cima += 4;
    if (descer) baixo += 4;
    montado = montar(cima, baixo);
  }
  const { P, iw, ih, xm, ym, cantos, bolhas } = montado;

  // os rótulos das médias (Poppins 11,5px, cerca de 6,3px por letra). O do eixo X fica embaixo, à direita
  // do traço; se ali ele encosta no nome da Vaca leiteira (no celular), vai para cima do desenho, no meio
  const larguraMedia = (texto: string) => texto.length * 6.3;
  const wx = larguraMedia(corteX.rotulo);
  const cantoDireito = cantos.find((c) => c.id === 'vaca-leiteira')?.caixa;
  const medXAcima = cantoDireito != null && xm + 5 + wx + 6 > cantoDireito.x;
  const mediaX = medXAcima
    ? ({ x: xm, y: P.t - 6, ancora: 'middle' } as const)
    : ({ x: xm + 5, y: P.t + ih - 6, ancora: 'start' } as const);
  const caixaMediaX: Caixa = { x: medXAcima ? xm - wx / 2 : xm + 5, y: mediaX.y - 11, w: wx, h: 13 };
  // o do eixo Y fica junto da linha, na ponta direita e em cima; se uma bolha está ali, embaixo da linha
  // ou na outra ponta
  const wy = larguraMedia(corteY.rotulo);
  const lugaresY = (['end', 'start'] as const).flatMap((ancora) =>
    [ym - 6, ym + 14].map((y) => {
      const x = ancora === 'end' ? W - P.r - 4 - wy : P.l + 4;
      return { x, y, ancora, caixa: { x, y: y - 11, w: wy, h: 13 } satisfies Caixa };
    }),
  );
  const mediaY = lugaresY.find((l) => !bolhas.some((b) => tocaCaixa(b, l.caixa))) ?? lugaresY[0]!;
  const rotulos = posicionarRotulos(
    pontos
      .map((p, i) => ({ p, i }))
      .filter(({ p }) => p.rotular)
      .sort((a, b) => b.p.tamanho - a.p.tamanho)
      .map(({ p, i }) => ({ i, largura: larguraDoNome(p.nome) })),
    bolhas,
    { x: P.l, y: P.t, w: iw, h: ih },
    [...cantos.map((c) => c.caixa), caixaMediaX, mediaY.caixa],
  );
  return { W, H, ...montado, mediaX, mediaY, rotulos };
}
