// Cartões da Equipe comercial no padrão visual M3.8 (prefixo eq-), mockup M3.11.4 (eq.html,
// #/demo/equipe-comercial). Entram na união `Cartao` de painel.ts; quem desenha é
// `src/screens/paineis/equipe/CartoesEquipe.tsx`, que também embrulha os cartões antigos da tela
// (contra-meta, graficos, tabela) no cartão grande.
// Hoje escrito à mão; no futuro estes tipos serão gerados do OpenAPI da API.
// Como no resto do contrato, tudo vem pronto: rótulo, nome, texto, status, os grupos de colunas e os
// rótulos das colunas. O front só formata e desenha.

import type { CartaoTabela, LarguraCartao } from './painel';
import type { Status } from './visaoGeral';

/** Um quadro dos "Destaques do mês": quem entrega e quem precisa de apoio. */
export interface ItemDestaqueMes {
  // a linha de cima, pronta ("Destaque · Mais vendas", "Atenção! Precisa de apoio")
  rotulo: string;
  // o nome da pessoa, em Saira 26
  titulo: string;
  texto: string;
  // filete e sinal do quadro
  status: Status;
}

/** "Destaques do mês": os quadros com filete e sinal, sem moldura de cartão em volta. */
export interface CartaoEqDestaques {
  tipo: 'eq-destaques';
  id: string;
  largura: LarguraCartao;
  // nome da região para o leitor de tela
  titulo: string;
  itens: ItemDestaqueMes[];
}

/** Um grupo de colunas da tabela de indicadores (a chave em cima da tabela). */
export interface GrupoColunasEquipe {
  id: string;
  // o nome na chave ("Vendas e projeção")
  rotulo: string;
  // índices de `colunas` do cartão, na ordem em que aparecem (a primeira, o vendedor, entra em todos)
  colunas: number[];
}

/**
 * "Indicadores por vendedor": a tabela do report com uma chave de grupos de colunas. A tabela é a de
 * `CartaoTabela` (colunas, linhas, farol, filtros); a chave mostra um grupo por vez.
 */
export interface CartaoEqIndicadores extends Omit<CartaoTabela, 'tipo'> {
  tipo: 'eq-indicadores';
  // nome da chave para o leitor de tela ("Indicadores")
  rotuloGrupos: string;
  grupos: GrupoColunasEquipe[];
  // id do grupo que abre primeiro; sem ele, o primeiro
  grupoPadrao?: string | null;
}

export type CartaoEquipe = CartaoEqDestaques | CartaoEqIndicadores;

export function ehCartaoEquipe(c: { tipo: string }): c is CartaoEquipe {
  return c.tipo.startsWith('eq-');
}
