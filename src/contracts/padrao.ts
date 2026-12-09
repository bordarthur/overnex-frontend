// Contrato das peças comuns do padrão visual M3.8 (manual do padrão, seções 5.2, 5.3, 5.7 e 11): o cartão
// pequeno do topo, a linha de números e a cascata do Caixa nos próximos dias. Os mesmos campos valem nos
// destaques e apoios dos painéis, nos kpis da Visão geral e nos cartões de cada painel que usam estas peças.
// Hoje escrito à mão; no futuro estes tipos serão gerados do OpenAPI da API.
// Como no resto do contrato, tudo vem pronto: número, status, desvio, referência, textos e a série do
// minigráfico. O front só formata e desenha.

import type { JanelaProximosDias, ModoProximosDias, Status, Unidade, Valor } from './visaoGeral';

/** Série do minigráfico de 6 meses (e do gráfico ampliado na caixa explicativa). */
export interface TendenciaVgx {
  // um rótulo por ponto ("mai-26"); o eixo mostra o primeiro e o último
  rotulos: string[];
  // realizado, a linha preta; o último ponto leva a cor do status
  real: number[];
  // referência (meta, orçado, média), o tracejado cinza; vazia ou ausente: sem tracejado
  referencia?: (number | null)[] | null;
  // faixa saudável, de/até, na escala dos valores
  faixa?: [number, number] | null;
  unidade: Unidade;
  casas?: number;
  // nomes das duas linhas na dica ("Vendido até o 7º dia útil", "Meta até a data")
  nomes?: { real?: string; referencia?: string } | null;
  // 'colunas': os valores em R$ do Resultado, uma coluna por mês desde o zero
  estilo?: 'linha' | 'colunas' | null;
}

/** Barra de progresso do cartão (Meta do mês): os trechos e as marcas, do zero a `max`. */
export interface ProgressoVgx {
  // o fim da barra (a supermeta)
  max: number;
  // o que o leitor de tela lê no lugar da barra
  aria: string;
  // real: azul cheio; proj: listrado azul
  trechos: { estilo: 'real' | 'proj'; de: number; ate: number; rotulo: string }[];
  // traço da meta (laranja); secundaria: traço cinza com o rótulo embaixo
  marcas: { valor: number; rotulo: string; secundaria?: boolean | null }[];
}

/**
 * Cartão pequeno do topo e item da linha de números (manual 5.2 e 5.3). Vem com `padrao: 'vgx'` nos
 * destaques e nos apoios dos painéis; sem ele, o painel desenha o formato antigo (`ItemValor`).
 */
export interface ItemVgx {
  padrao: 'vgx';
  rotulo: string;
  // número a formatar pela unidade, ou texto pronto
  valor: Valor | string;
  // a referência em cinza, depois do desvio ("meta R$ 6,90 mi", "orçado 34,1%")
  curto?: string | null;
  // desvio com a seta: em texto, vai como veio ("−5%", "na meta"); a seta sai do sinal da frente
  delta?: Valor | string | null;
  // true: o desvio em vermelho; false: em azul (qualquer que seja o status)
  deltaRuim?: boolean | null;
  // sem status, o cartão é neutro: sem sinal, sem filete, último ponto preto
  status?: Status | null;
  // texto da caixa explicativa (clicar no cartão)
  explicacao?: string | null;
  // "Como o status é dado:", na caixa
  regra?: string | null;
  tendencia?: TendenciaVgx | null;
  // no lugar do minigráfico, a barra de progresso (Meta do mês)
  progresso?: ProgressoVgx | null;
  // tela do link "Ver painel →" na caixa; só aparece se a tela existe e é da pessoa
  telaDestino?: string | null;
  // 'cadastro': o valor veio de cadastro manual (etiqueta ao lado do rótulo)
  origem?: 'dw' | 'cadastro' | null;
}

/**
 * Caixa nos próximos dias, em cascata vertical (manual 11: a mesma na Visão geral, `vgx-janelas`, e em
 * Receber e pagar, `rp-cascata`): saldo de hoje → + a receber → (+ vendas novas) → − a pagar → (− contas
 * a lançar) → caixa no fim. Uma janela por vez (7, 15 ou 30 dias) e um modo por vez ("Só o lançado",
 * "Com a projeção"). O fim de cada janela, em cada modo, vem pronto, com o status.
 */
export interface CaixaProximosDias {
  id: string;
  titulo: string;
  // vai na caixa explicativa (clicar no título), com `explicacao` e `nota`
  subtitulo?: string | null;
  explicacao?: string | null;
  // o "i" ao lado do título
  explicacaoSimples?: string | null;
  nota?: string | null;
  // o status do cartão na contagem da faixa da seção; o sinal do canto é o do fim da janela escolhida
  status?: Status | null;
  regra?: string | null;
  telaDestino?: string | null;
  // o primeiro é o padrão
  modos: ModoProximosDias[];
  legenda: { saldo: string | null; receber: string; novas?: string | null; pagar: string; falta: string };
  saldo: Valor | null;
  // caixa mínimo da empresa: a linha tracejada vermelha ("caixa mínimo R$ 500 mil")
  minimo: { valor: number; rotulo: string } | null;
  janelas: JanelaProximosDias[];
  // índice da janela que abre primeiro; sem ele, a última
  janelaPadrao?: number | null;
}
