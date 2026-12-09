import type { Unidade } from '../../../contracts/visaoGeral';
import { MENOS, nf } from '../../../format';

// Formatos dos gráficos e da lista de Clientes (os do mockup, pacote 08). Só apresentam o número que veio.

/** Reais inteiros, por extenso: "R$ 2.995". */
export const reaisInteiros = (v: number) => `R$ ${nf(0).format(v)}`;

/** Reais curtos com duas casas no milhão: "R$ 7,40 mi", "R$ 160 mil"; abaixo de mil, por extenso. */
export function reaisCurtos(v: number, casas = 2) {
  const a = Math.abs(v);
  const s = v < 0 ? MENOS : '';
  if (a >= 1e6) return `${s}R$ ${nf(casas).format(a / 1e6)} mi`;
  if (a >= 1e3) return `${s}R$ ${nf(0).format(a / 1e3)} mil`;
  return `${s}R$ ${nf(0).format(a)}`;
}

/** Número inteiro ("2.184"). */
export const inteiro = (v: number) => nf(0).format(v);

/** Percentual com uma casa e o sinal da frente: "+2,3%", "−4,1%". */
export const pctComSinal = (v: number) => `${v > 0 ? '+' : v < 0 ? MENOS : ''}${nf(1).format(Math.abs(v))}%`;

/** O valor de uma série pela unidade: reais por extenso, ou o número com as casas que vieram. */
export function formatoDaSerie(unidade: Unidade, casas?: number | null) {
  if (unidade === 'brl') return reaisInteiros;
  if (unidade === 'pct') return (v: number) => `${nf(casas ?? 1).format(v)}%`;
  return (v: number) => nf(casas ?? 0).format(v);
}
