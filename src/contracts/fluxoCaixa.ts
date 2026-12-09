// Contrato do painel Fluxo de caixa no padrão visual M3.8 (mockup M3.9.2, overnex-m3_9_2-10-fluxo-caixa,
// #/demo/fluxo-caixa). Os outros cartões continuam os de sempre (`graficos`, `provisoes`, `origem-projecao`,
// `tabela`, `arvore-mensal`), com `cabecalho: 'vgx'`; aqui ficam só os dois cartões novos.
// Hoje escrito à mão; no futuro estes tipos serão gerados do OpenAPI da API.
// Como no resto do contrato, tudo vem pronto: o total, a proporção de cada grupo e o texto das dicas.

import type { CartaoBase, GraficoCascata } from './painel';
import type { Unidade, Valor } from './visaoGeral';

/** Um grupo de saída do "Para onde vai o caixa": o valor, a parte do total (0 a 1) e a dica pronta. */
export interface DestinoDoCaixa {
  rotulo: string;
  valor: Valor;
  // largura da barra: a parte do total previsto, de 0 a 1
  proporcao: number;
  // ao passar o mouse ou focar ("R$ 4.160.000 · 64% das saídas previstas")
  dica?: string | null;
}

/** "Para onde vai o caixa em 30 dias": o total previsto em cima e uma barra por grupo, na parte do total. */
export interface CartaoDestinos extends CartaoBase {
  tipo: 'fc-destinos';
  // "Total previsto"; sem ele, só as barras
  total?: { rotulo: string; valor: Valor } | null;
  itens: DestinoDoCaixa[];
}

/**
 * "Do saldo inicial ao saldo final": a ponte, um passo por linha, com o nome e o valor à esquerda e a
 * barra de `de` a `ate` à direita. Os passos são os da cascata (já calculados); `piso` é o começo da
 * escala, para as diferenças pequenas aparecerem (vai na `nota`).
 */
export interface CartaoPonte extends CartaoBase {
  tipo: 'fc-ponte';
  unidade: Unidade;
  piso?: number | null;
  passos: GraficoCascata['passos'];
}

export type CartaoFluxoCaixa = CartaoDestinos | CartaoPonte;

const TIPOS_FLUXO = new Set(['fc-destinos', 'fc-ponte']);

/** O cartão é do Fluxo de caixa no padrão novo (`fc-…`). */
export const ehCartaoFluxoCaixa = (c: { tipo: string }): c is CartaoFluxoCaixa => TIPOS_FLUXO.has(c.tipo);
