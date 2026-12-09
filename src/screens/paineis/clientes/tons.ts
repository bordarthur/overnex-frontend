// Tons de cinza das composições de Clientes (manual 6.9: degradê da base, k0 o mais escuro). É só
// desenho, pela posição na lista que veio: nenhum tom diz status.

const TONS = ['k0', 'k1', 'k2', 'k3'] as const;
export type Tom = (typeof TONS)[number];

/** Tons das curvas, da que mais vende (a mais escura) à que menos vende; com três, pula o k1 (mockup). */
export function tonsDasCurvas(n: number): Tom[] {
  if (n === 3) return ['k0', 'k2', 'k3'];
  return Array.from({ length: n }, (_, i) => TONS[Math.min(i, TONS.length - 1)]!);
}

/** Tons das faixas, da primeira (a mais clara) à última (a mais escura): o ticket maior é o mais escuro. */
export function tonsDasFaixas(n: number): Tom[] {
  return Array.from({ length: n }, (_, i) => TONS[Math.max(0, Math.min(TONS.length - 1, n - 1 - i))]!);
}

/** Tons claros, em que o número dentro da barra vai em tinta escura. */
export const ehClaro = (t: Tom) => t === 'k2' || t === 'k3';

/** Trechos de uma barra de 0 a 100% (participações inteiras que somam 100), em pixels. */
export function trechosDe(pcts: number[], x0: number, largura: number) {
  let acc = 0;
  return pcts.map((p) => {
    const de = x0 + (acc / 100) * largura;
    acc += p;
    return { de, ate: x0 + (acc / 100) * largura, p };
  });
}

/** As três maiores partes de uma barra (regra da composição: número dentro só nelas). */
export const tresMaiores = (pcts: number[]) =>
  new Set(
    pcts
      .map((p, i) => [p, i] as const)
      .sort((a, b) => b[0] - a[0])
      .slice(0, 3)
      .map(([, i]) => i),
  );
