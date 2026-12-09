import type { Unidade } from '../../../contracts/visaoGeral';
import { formatarRotulo, nf } from '../../../format';

// Formatos curtos dos gráficos de Vendas (os do mockup, pacote 07). Só apresentam o número que veio.

/** Reais no rótulo do gráfico, sem casas no milhão: "337 mil", "6,9 mi". */
export const reais0 = (v: number) => formatarRotulo(v, 'brl');

/** Reais com duas casas no milhão: "2,18 mi", "948 mil". */
export const reais2 = (v: number) => formatarRotulo(v, 'brl', 2);

/** Percentual inteiro, como aparece em cima das colunas: 94,8 → "95%". */
export const pctInteiro = (v: number) => `${nf(0).format(v)}%`;

/** Percentual como veio, com as casas que tiver (a dica): 94,8 → "94,8%". */
export const pctComoVeio = (v: number) => `${v.toLocaleString('pt-BR')}%`;

/** Número pela unidade, com o sufixo (as toneladas da visão Volume: "162 t"). */
export function formatoDaEscala(unidade: Unidade, casas?: number, sufixo?: string | null) {
  return (v: number) => {
    const s = formatarRotulo(v, unidade, casas);
    return sufixo ? `${s} ${sufixo}` : s;
  };
}
