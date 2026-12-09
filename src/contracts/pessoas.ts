// Contrato dos cartões do painel Pessoas no padrão visual M3.8 (mockup M3.9.5). Os outros cartões da tela
// continuam os de sempre (`numero-grafico`, `graficos`, `tabela`, `barras-horizontais`, `lista-detalhe`),
// com `cabecalho: 'vgx'` para o cabeçalho do padrão novo.
// Hoje escrito à mão; no futuro estes tipos serão gerados do OpenAPI da API.
// Como no resto do contrato, tudo vem pronto: números, participações, textos e status.

import type { LarguraCartao } from './painel';
import type { ItemVgx } from './padrao';
import type { Unidade } from './visaoGeral';

/** "O que mudou na equipe": o título da seção e a linha de números (manual 5.3), sem cartão em volta. */
export interface CartaoPesMudancas {
  tipo: 'pes-mudancas';
  id: string;
  largura: LarguraCartao;
  titulo: string;
  itens: ItemVgx[];
}

/**
 * "Colaboradores por setor": uma coluna por mês, que representa 100% da equipe do mês, dividida pelos
 * setores (na ordem das séries, do mais escuro ao mais claro). O total vai em cima da coluna.
 */
export interface CartaoPesComposicao {
  tipo: 'pes-composicao';
  id: string;
  largura: LarguraCartao;
  titulo: string;
  subtitulo?: string | null;
  // o "i" e a caixa ao clicar no título
  explicacao?: string | null;
  unidade: Unidade;
  // embaixo de cada coluna ("out/25")
  rotulos: string[];
  // título da dica e começo do texto do leitor de tela, um por mês ("out/25 · 125 pessoas")
  titulos: string[];
  // pessoas no mês, em cima de cada coluna
  totais: number[];
  series: {
    nome: string;
    // pessoas do setor em cada mês
    valores: number[];
    // participação do setor na equipe do mês, em % (53,6), já calculada
    participacoes: number[];
  }[];
}

export type CartaoPessoas = CartaoPesMudancas | CartaoPesComposicao;

/** O cartão é do padrão novo do Pessoas pelo prefixo do tipo. */
export const ehCartaoPessoas = <C extends { tipo: string }>(c: C): c is C & CartaoPessoas =>
  c.tipo.startsWith('pes-');
