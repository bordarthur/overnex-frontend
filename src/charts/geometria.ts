// Geometria pura dos gráficos (sem React), portada do mockup.

/** Ticks "redondos" entre lo e hi (porta `niceTicks`). */
export function ticksRedondos(lo: number, hi: number, quantidade: number): number[] {
  const bruto = (hi - lo) / quantidade;
  if (!(bruto > 0) || !Number.isFinite(bruto)) return [lo];
  const mag = Math.pow(10, Math.floor(Math.log10(bruto)));
  const r = bruto / mag;
  const passo = (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag;
  const out: number[] = [];
  for (let t = Math.ceil(lo / passo) * passo; t <= hi + 1e-9; t += passo) out.push(+t.toFixed(10));
  return out;
}

/**
 * O domínio de um eixo de valores: do menor ao maior, com folga embaixo e em cima (`abaixo` e `acima`,
 * em fração da amplitude) e os ticks redondos dentro dele (o domínio cobre o primeiro e o último,
 * mesmo com arredondamento). `piso`: o domínio desce pelo menos até ele (o zero das séries que nunca
 * ficam negativas) antes da folga.
 */
export function dominioComTicks(
  valores: number[],
  { abaixo, acima, piso }: { abaixo: number; acima: number; piso?: number },
): { lo: number; hi: number; ticks: number[] } {
  let lo = Math.min(...valores);
  let hi = Math.max(...valores);
  if (piso != null) lo = Math.min(lo, piso);
  const sp = hi - lo || 1;
  lo -= sp * abaixo;
  hi += sp * acima;
  const ticks = ticksRedondos(lo, hi, 4);
  return { lo: Math.min(lo, ticks[0] ?? lo), hi: Math.max(hi, ticks[ticks.length - 1] ?? hi), ticks };
}

const prender = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

/**
 * Rotação do ponteiro do velocímetro, em graus: 0 aponta para o mínimo (esquerda), 180 para o máximo (direita).
 * Valores fora da escala ficam presos nas pontas.
 */
export function anguloPonteiro(valor: number, min: number, max: number): number {
  if (!(max > min)) return 0;
  return ((prender(valor, min, max) - min) / (max - min)) * 180;
}

/** Ângulo polar (radianos) de um valor no semicírculo: π no mínimo, 0 no máximo. */
export function anguloRad(valor: number, min: number, max: number): number {
  return Math.PI * (1 - anguloPonteiro(valor, min, max) / 180);
}

/** Ponto no círculo de centro (cx, cy), com y para baixo como no SVG. */
export function pontoPolar(cx: number, cy: number, raio: number, angulo: number): [number, number] {
  return [+(cx + raio * Math.cos(angulo)).toFixed(1), +(cy - raio * Math.sin(angulo)).toFixed(1)];
}

/**
 * O ponto mais alto (menor y, como no SVG) de uma linha entre x0 e x1, contando onde ela cruza as
 * bordas do trecho. Sem linha no trecho, null.
 */
export function topoDoCaminho(pts: [number, number][], x0: number, x1: number): number | null {
  const ys: number[] = [];
  pts.forEach(([px, py], i) => {
    if (px >= x0 && px <= x1) ys.push(py);
    const prox = pts[i + 1];
    if (!prox) return;
    for (const borda of [x0, x1]) {
      if (borda > px && borda < prox[0]) ys.push(py + ((prox[1] - py) * (borda - px)) / (prox[0] - px));
    }
  });
  return ys.length > 0 ? Math.min(...ys) : null;
}

/** Rótulo em até duas linhas, quebrado no meio das palavras ("Custo da" / "mercadoria"). */
export function quebrarRotulo(rotulo: string): [string, string] {
  const palavras = rotulo.split(' ');
  if (palavras.length < 2) return [rotulo, ''];
  const meio = Math.ceil(palavras.length / 2);
  return [palavras.slice(0, meio).join(' '), palavras.slice(meio).join(' ')];
}

/**
 * Âncora de um texto centrado em `x` que não sai do gráfico (de 0 a `largura`): perto da borda, ele
 * encosta nela por dentro. `porLetra`: largura aproximada de cada letra (Poppins 11px: 6,2).
 */
export function dentroDaLargura(
  x: number,
  texto: string,
  largura: number,
  porLetra = 6.2,
): { x: number; ancora: 'start' | 'middle' | 'end' } {
  const meio = (texto.length * porLetra) / 2;
  if (x - meio < 0) return { x: 1, ancora: 'start' };
  if (x + meio > largura) return { x: largura - 1, ancora: 'end' };
  return { x, ancora: 'middle' };
}

/** Largura aproximada do maior rótulo do eixo x (Poppins 11px: cerca de 6,2px por letra), com folga. */
export function larguraDoRotulo(rotulos: string[]): number {
  return Math.max(0, ...rotulos.map((r) => r.length)) * 6.2 + 8;
}

/**
 * De quantos em quantos rótulos do eixo x mostrar para não encavalar. Cada rótulo precisa do maior
 * entre `minimo` (o espaçamento de sempre do gráfico) e o tamanho dele ("out-25" pede mais que "out").
 * `peloMenos`: quantos rótulos cabem no mínimo, mesmo apertados.
 */
export function passoDosRotulos(
  rotulos: string[],
  larguraUtil: number,
  { minimo = 0, peloMenos = 1 }: { minimo?: number; peloMenos?: number } = {},
): number {
  const espaco = Math.max(minimo, larguraDoRotulo(rotulos));
  return Math.max(1, Math.ceil(rotulos.length / Math.max(peloMenos, Math.floor(larguraUtil / espaco))));
}

/** Um número escrito no gráfico: centro em x, linha de base em y. */
export interface TextoNoGrafico {
  x: number;
  y: number;
  texto: string;
}

/**
 * Quais números mostrar para nenhum encostar no outro: do último para o primeiro (o mês mais recente
 * sempre aparece), cada um entra se a caixa dele não encosta na de um que já entrou. `letra`: largura
 * média de uma letra no tamanho do texto (padrão: Poppins 600 12, o valor em cima da coluna do manual
 * M3.8); `altura`: da caixa, acima da linha de base.
 */
export function textosSemEncostar(textos: TextoNoGrafico[], letra = 7.2, altura = 12): boolean[] {
  const VAO = 4;
  const caixas = textos.map((t) => {
    const w = t.texto.length * letra;
    return { esq: t.x - w / 2, dir: t.x + w / 2, topo: t.y - altura, base: t.y };
  });
  const mostrar = textos.map(() => false);
  const postos: number[] = [];
  for (let i = caixas.length - 1; i >= 0; i--) {
    if (!textos[i]!.texto) continue;
    const c = caixas[i]!;
    const bate = postos.some((j) => {
      const o = caixas[j]!;
      return c.esq < o.dir + VAO && o.esq < c.dir + VAO && c.topo < o.base + 2 && o.topo < c.base + 2;
    });
    if (!bate) {
      mostrar[i] = true;
      postos.push(i);
    }
  }
  return mostrar;
}

/**
 * Ticks redondos cujos rótulos, já formatados, não se repetem: com uma casa, o passo de 0,05 daria
 * "1,8", "1,8", "1,9", "1,9". Tenta de `quantidade` para menos até todos os rótulos (e os dos vizinhos
 * de fora, para o passo nunca ficar menor que a última casa mostrada) serem diferentes. Devolve só os
 * ticks de dentro do intervalo aberto (lo, hi); se nenhum passo serve, fica um tick só.
 */
export function ticksLegiveis(
  lo: number,
  hi: number,
  quantidade: number,
  formatar: (v: number) => string,
): number[] {
  let dentro: number[] = [];
  for (let q = quantidade; q >= 1; q--) {
    dentro = ticksRedondos(lo, hi, q).filter((t) => t > lo && t < hi);
    if (dentro.length <= 1) return dentro;
    const passo = dentro[1]! - dentro[0]!;
    const rotulos = [dentro[0]! - passo, ...dentro, dentro[dentro.length - 1]! + passo].map(formatar);
    if (new Set(rotulos).size === rotulos.length) return dentro;
  }
  return dentro.slice(0, 1);
}

/** Faixa vertical ocupada por um texto no gráfico (topo e base, com y para baixo como no SVG). */
export interface FaixaY {
  topo: number;
  base: number;
}

const encosta = (a: FaixaY, b: FaixaY, vao: number) => a.topo < b.base + vao && b.topo < a.base + vao;

/**
 * Linha de base de um número escrito acima (`embaixo` falso) ou abaixo de um ponto, sem a linha
 * horizontal de referência em `yLinha` atravessando o texto: se ela passa pela caixa dele, o número vai
 * para o outro lado da linha, longe do ponto. `altura`: do texto, acima da linha de base.
 */
export function longeDaLinha(y: number, yLinha: number | null | undefined, embaixo: boolean, altura = 11) {
  if (yLinha == null || !encosta({ topo: y - altura, base: y + 3 }, { topo: yLinha, base: yLinha }, 0)) {
    return y;
  }
  return embaixo ? yLinha + altura + 4 : yLinha - 5;
}

/**
 * Linha de base do rótulo de duas linhas no fim da referência ("Média" em cima, "1,8" embaixo), à direita
 * do último ponto. Fica na altura da linha (`yLinha`), a não ser que encoste no número do último ponto
 * quando ele também está à direita (`valor`: a faixa dele). Aí sai para cima ou para baixo, primeiro
 * para o lado em que a linha de referência está, sem passar de `limite`.
 */
export function yDoRotuloFim(yLinha: number, valor: FaixaY | null, limite: FaixaY): number {
  const VAO = 4;
  // o nome tem uns 11 px acima da linha de base; o valor, 17 px abaixo dela e mais 3 de descida
  const caixa = (yb: number): FaixaY => ({ topo: yb - 11, base: yb + 20 });
  const cabe = (yb: number) => caixa(yb).topo >= limite.topo && caixa(yb).base <= limite.base;
  const prender = (yb: number) => Math.max(limite.topo + 11, Math.min(limite.base - 20, yb));
  const natural = yLinha - 3;
  if (!valor || !encosta(caixa(natural), valor, VAO)) return prender(natural);
  const abaixo = valor.base + VAO + 11;
  const acima = valor.topo - VAO - 20;
  const ordem = yLinha >= (valor.topo + valor.base) / 2 ? [abaixo, acima] : [acima, abaixo];
  return ordem.find(cabe) ?? prender(ordem[0]!);
}
