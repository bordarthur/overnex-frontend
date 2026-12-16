// Geometria dos rótulos e linhas dos gráficos do padrão visual M3.8 (manual 6.1, 6.4 e 11). Só posição
// na tela, em pixels: nada de regra de negócio.

/** Posição e âncora de um texto no SVG. */
export interface Ancorado {
  x: number;
  textAnchor: 'start' | 'middle' | 'end';
}

/**
 * Texto centrado em `cx`, sem sair do gráfico de largura `w`: perto da borda, alinha à borda (manual 6.4).
 * A largura do texto é estimada por letra (6,4 px na Poppins 12).
 */
export function centrado(cx: number, texto: string | number, w: number, porLetra = 6.4): Ancorado {
  const meio = (String(texto).length * porLetra) / 2;
  if (cx + meio > w) return { x: w, textAnchor: 'end' };
  if (cx - meio < 0) return { x: 0, textAnchor: 'start' };
  return { x: cx, textAnchor: 'middle' };
}

/** Rótulo preso a uma âncora `y`; `pos` é onde ele fica, depois de espalhado. */
export interface RotuloEspalhado {
  y: number;
  pos?: number;
}

/**
 * Espalha rótulos de duas linhas em volta das âncoras (`y` de cada um): mantém a ordem, o vão mínimo
 * `vao` entre centros e a média no lugar, sem passar do topo (`min`) nem da base (`max`). Grava `pos`
 * (o centro do rótulo) em cada item e devolve a mesma lista, na ordem em que veio.
 */
export function espalhar<T extends RotuloEspalhado>(
  itens: T[],
  vao: number,
  min: number,
  max: number,
): (T & { pos: number })[] {
  const ord = [...itens].sort((a, b) => a.y - b.y) as (T & { pos: number })[];
  if (ord.length === 0) return ord;
  ord.forEach((it, i) => {
    it.pos = i ? Math.max(it.y, ord[i - 1]!.pos + vao) : it.y;
  });
  const media = ord.reduce((t, it) => t + (it.y - it.pos), 0) / ord.length;
  ord.forEach((it) => {
    it.pos += media;
  });
  const primeiro = ord[0]!;
  if (primeiro.pos < min) {
    const d = min - primeiro.pos;
    ord.forEach((it) => {
      it.pos += d;
    });
  }
  ord.forEach((it, i) => {
    if (i) it.pos = Math.max(it.pos, ord[i - 1]!.pos + vao);
  });
  const fim = ord[ord.length - 1]!;
  if (fim.pos > max) {
    const d = fim.pos - max;
    ord.forEach((it) => {
      it.pos -= d;
    });
  }
  return itens as (T & { pos: number })[];
}

/**
 * Afasta rótulos que ficariam um em cima do outro: de cima para baixo, cada um fica a pelo menos `vao`
 * px do anterior. Muda o `y` de cada item e devolve a mesma lista, na ordem em que veio.
 */
export function afastar<T extends { y: number }>(itens: T[], vao = 14): T[] {
  const ord = [...itens].sort((a, b) => a.y - b.y);
  for (let i = 1; i < ord.length; i++) {
    const atual = ord[i]!;
    const antes = ord[i - 1]!;
    if (atual.y - antes.y < vao) atual.y = antes.y + vao;
  }
  return itens;
}

/**
 * Caminho suave e monotônico (Fritsch–Carlson) pelos pontos: os trechos planos continuam planos e a
 * subida não passa do ponto. Com um ponto por dia corrido, o acumulado vira uma escadinha suavizada.
 */
export function caminhoSuave(pts: [number, number][]): string {
  const n = pts.length;
  if (n < 2) return '';
  const dx: number[] = [];
  const m: number[] = [];
  const t: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    dx.push(pts[i + 1]![0] - pts[i]![0]);
    m.push((pts[i + 1]![1] - pts[i]![1]) / dx[i]!);
  }
  t.push(m[0]!);
  for (let i = 1; i < n - 1; i++) t.push(m[i - 1]! * m[i]! <= 0 ? 0 : (m[i - 1]! + m[i]!) / 2);
  t.push(m[n - 2]!);
  for (let i = 0; i < n - 1; i++) {
    if (m[i] === 0) {
      t[i] = 0;
      t[i + 1] = 0;
      continue;
    }
    const a = t[i]! / m[i]!;
    const b = t[i + 1]! / m[i]!;
    const q = a * a + b * b;
    if (q > 9) {
      const k = 3 / Math.sqrt(q);
      t[i] = k * a * m[i]!;
      t[i + 1] = k * b * m[i]!;
    }
  }
  const f = (v: number) => v.toFixed(1);
  let d = `M${f(pts[0]![0])},${f(pts[0]![1])}`;
  for (let i = 0; i < n - 1; i++) {
    const [x0, y0] = pts[i]!;
    const [x1, y1] = pts[i + 1]!;
    const h3 = dx[i]! / 3;
    d += `C${f(x0 + h3)},${f(y0 + t[i]! * h3)} ${f(x1 - h3)},${f(y1 - t[i + 1]! * h3)} ${f(x1)},${f(y1)}`;
  }
  return d;
}

/** Pontos de um `polyline` ("x,y x,y"), com uma casa. */
export const pontosDe = (lista: [number, number][]) =>
  lista.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');

/**
 * Degraus de uma cascata (manual 11, Caixa nos próximos dias): cada barra começa onde a anterior terminou;
 * as de `do zero` (o saldo de hoje, o fim da janela) vão do zero ao valor e viram o novo ponto de partida.
 * Só empilha o que veio, para desenhar: o fim vem pronto da API.
 */
export function empilhar<T extends { v: number }>(
  passos: T[],
  doZero: (passo: T) => boolean,
): (T & { de: number; ate: number })[] {
  return passos.reduce<(T & { de: number; ate: number })[]>((barras, p) => {
    const antes = barras[barras.length - 1]?.ate ?? 0;
    barras.push(doZero(p) ? { ...p, de: 0, ate: p.v } : { ...p, de: antes, ate: antes + p.v });
    return barras;
  }, []);
}

/**
 * Se o número do eixo, escrito por dentro na esquerda (`x`, linha de base `yNumero`), ficaria sob o
 * rótulo do realizado de hoje, que termina 10 px antes do ponto (`hx`, `hy`) e fica 12 px acima dele.
 */
export function eixoSobOHoje(
  numero: string,
  x: number,
  yNumero: number,
  hoje: string,
  hx: number,
  hy: number,
) {
  const fimNumero = x + numero.length * 6.6;
  const inicioHoje = hx - 10 - hoje.length * 8.6;
  return Math.abs(yNumero - (hy - 12)) < 16 && fimNumero + 4 > inicioHoje;
}
