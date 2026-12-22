// Cores das composições de Clientes: as faixas de ticket em degradê de cinza (manual 6.9: k0 o mais
// escuro) e as curvas A, B e C com uma cor da paleta de categorias cada (cv0 a cv2, de --cat-1 a --cat-3;
// tarefa 18697). É só desenho, pela posição na lista que veio: nenhuma cor diz status.

const TONS = ['k0', 'k1', 'k2', 'k3'] as const;
const CURVAS = ['cv0', 'cv1', 'cv2'] as const;
export type Tom = (typeof TONS)[number] | (typeof CURVAS)[number];

/** Cores das curvas, da que mais vende à que menos vende. */
export function tonsDasCurvas(n: number): Tom[] {
  return Array.from({ length: n }, (_, i) => CURVAS[Math.min(i, CURVAS.length - 1)]!);
}

/** Tons das faixas, da primeira (a mais clara) à última (a mais escura): o ticket maior é o mais escuro. */
export function tonsDasFaixas(n: number): Tom[] {
  return Array.from({ length: n }, (_, i) => TONS[Math.max(0, Math.min(TONS.length - 1, n - 1 - i))]!);
}

const NUMERO: Partial<Record<Tom, string>> = {
  k2: ' escuro',
  k3: ' escuro',
  cv0: ' sobre-cat',
  cv2: ' sobre-cat',
};

/** Classe do número dentro da barra: escuro nos tons claros, quase preto na --cat-1 e na --cat-3 (contraste). */
export const classeDoNumero = (t: Tom) => NUMERO[t] ?? '';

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
