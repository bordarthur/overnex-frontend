// Cartões de seção da Visão geral no padrão visual M3.8 (prefixo vgx-). Entram na união `CartaoSecao`
// de visaoGeral.ts; quem desenha é `src/screens/visao-geral/CartaoSecaoVgx.tsx`.
// Hoje escrito à mão; no futuro estes tipos serão gerados do OpenAPI da API.

import type { CaixaProximosDias } from './padrao';
import type { Status, Unidade } from './visaoGeral';

/** Caixa nos próximos dias em cascata (substitui 'proximos-dias'): a cascata comum, `CascataCaixa`. */
export interface CartaoVgxJanelas extends CaixaProximosDias {
  tipo: 'vgx-janelas';
}

// ---------- cartão 'vgx-andamento' (Vendas) ----------

export interface DiaAcumulado {
  // eixo ("01")
  rotulo: string;
  // título da dica ("01/10")
  data: string;
  // false: dia sem venda (fim de semana, feriado): a faixa cinza
  util: boolean;
}

export interface AcumuladoAndamento {
  titulo: string;
  unidade: Unidade;
  explicacao: string;
  explicacaoSimples?: string | null;
  // um por dia corrido do mês
  dias: DiaAcumulado[];
  // índice do dia de hoje em `dias`
  hoje: number;
  // acumulado vendido até hoje (até `hoje`, inclusive); depois, ausente
  realizado: (number | null)[];
  // meta acumulada, um por dia
  meta: number[];
  // projeção e "para bater a meta", de hoje em diante (antes, null)
  previsto: (number | null)[];
  necessario: (number | null)[];
  // previstoCurto: o nome no rótulo do fim da linha no celular ("Proj."); folga: na dica do dia sem venda
  legenda: {
    realizado: string;
    meta: string;
    previsto: string;
    necessario: string;
    previstoCurto?: string | null;
    folga?: string | null;
  };
  // os valores dos rótulos: o de hoje e os do fim da linha
  rotulos: { hoje: string; previsto: string; meta: string };
}

/** O que a caixa mostra ao clicar num dia vendido: os números do dia e os produtos que mais venderam. */
export interface DetalheDia {
  titulo: string;
  texto: string;
  numeros: { rotulo: string; valor: string; status: Status | null }[];
  itens: { colunas: string[]; linhas: string[][] };
}

export interface DiaPorDia {
  rotulo: string;
  data: string;
  // meta do dia (o traço preto)
  meta: number;
  // vendido no dia; nos dias que faltam, a nova meta do dia
  valor: number;
  // bateu a meta do dia (saudavel) ou ficou abaixo (atencao); null nos dias que faltam
  status: Status | null;
  futuro?: boolean | null;
  // nos dias que faltam: a nova meta subiu (listrado vermelho) ou não baixou (cinza)
  subiu?: boolean | null;
  detalhe?: DetalheDia | null;
}

export interface PorDiaAndamento {
  titulo: string;
  unidade: Unidade;
  explicacao: string;
  explicacaoSimples?: string | null;
  // os dias úteis do mês
  dias: DiaPorDia[];
  // realizado: na dica; saudavel e atencao: os nomes das cores na legenda
  legenda: { realizado: string; meta: string; necessario: string; saudavel?: string; atencao?: string };
  // o rótulo de frase sobre os dias que faltam; `curto` quando o longo não cabe
  rotulos: { necessario: string; curto: string };
  // a legenda da nova meta: listrado vermelho (subiu) ou cinza (não baixou)
  subiu: boolean;
}

export interface MensalAndamento {
  titulo: string;
  unidade: Unidade;
  explicacao: string;
  explicacaoSimples?: string | null;
  rotulos: string[];
  // o mês corrente vem null: a projeção dele é `projecao`
  real: (number | null)[];
  meta: number[];
  projecao: number;
  rotuloProjecao: string;
  rotuloMeta: string;
  legenda: { realizado: string; meta: string; projecao: string; projecaoCurto?: string | null };
}

export interface CartaoVgxAndamento {
  tipo: 'vgx-andamento';
  id: string;
  telaDestino?: string | null;
  status?: Status | null;
  acumulado: AcumuladoAndamento;
  porDia: PorDiaAndamento;
  mensal: MensalAndamento;
}

// ---------- cartão 'vgx-par' (Estoque e Compras) ----------

interface BlocoBase {
  titulo: string;
  explicacao: string;
  explicacaoSimples?: string | null;
}

/** Estoque real × ideal por seção do estoque: o desvio, o status e o texto vêm prontos. */
export interface BlocoRealIdeal extends BlocoBase {
  tipo: 'real-ideal';
  unidade: Unidade;
  // o nome do traço do ideal, em cima dele e ao lado do valor ("ideal")
  rotuloIdeal: string;
  // os nomes das cores das barras (só os presentes vão para a legenda) e do traço
  legenda: { saudavel?: string; atencao?: string; critico?: string; ideal: string };
  linhas: {
    nome: string;
    real: number;
    ideal: number;
    status: Status;
    // "+68%", "−14%"
    desvio: string;
    // "acima", "abaixo"
    desvioTexto: string;
  }[];
}

/** Saúde do estoque: distribuição percentual em cinza (manual 6.7), em valor e em produtos. */
export interface BlocoSaude extends BlocoBase {
  tipo: 'saude';
  linhas: {
    rotulo: string;
    unidade: Unidade;
    // "R$ 4,50 mi", "412 produtos"
    totalTexto: string;
    // na ordem da barra (a primeira, no cinza mais escuro)
    partes: { nome: string; valor: number; percentual: number; texto: string }[];
  }[];
}

/**
 * Compras dos últimos meses contra a régua; o mês corrente com o comprado até hoje e a projeção. A régua
 * (`orcado`) é o orçamento de compras ou, sem ele, a mediana dos meses fechados: o nome vem na legenda.
 */
export interface BlocoComprasMes extends BlocoBase {
  tipo: 'compras-mes';
  rotulos: string[];
  real: number[];
  orcado: number[];
  // o mês (ou a projeção dele, no mês corrente) passou da régua: a coluna em laranja
  acima: boolean[];
  // o último mês ainda não fechou
  parcial: boolean;
  // "até 12/10"
  rotuloParcial: string;
  projetado: number | null;
  // em cima da coluna projetada ("projeção")
  rotuloProjecao: string;
  legenda: { comprado: string; acima: string; orcado: string; projecao: string };
}

/** Sugestão de compra: os produtos mais urgentes e o resumo. */
export interface BlocoSugestao extends BlocoBase {
  tipo: 'sugestao';
  colunas: string[];
  linhas: {
    produto: string;
    motivo: string;
    status: Status;
    dias: number;
    // "zerado", "3 dias"
    rotuloDias: string;
    quantidade: string;
    valor: string;
    // o mínimo do produto, quando muda de um para outro (o da seção do estoque); sem ele, o do bloco
    diasMinimo?: number | null;
  }[];
  diasIdeal: number;
  diasMinimo: number | null;
  resumo: { numero: string; texto: string; detalhe?: string | null; status: Status }[];
  rotuloLink?: string | null;
}

export type BlocoPar = BlocoRealIdeal | BlocoSaude | BlocoComprasMes | BlocoSugestao;

export interface CartaoVgxPar {
  tipo: 'vgx-par';
  id: string;
  titulo: string;
  telaDestino?: string | null;
  status?: Status | null;
  // proporção das colunas ("minmax(0, 5fr) minmax(0, 7fr)"); sem ela, duas iguais
  proporcao?: string | null;
  blocos: BlocoPar[];
}

export type CartaoSecaoVgx = CartaoVgxJanelas | CartaoVgxAndamento | CartaoVgxPar;

/** O cartão de seção é do padrão M3.8 pelo prefixo do tipo. */
export const ehCartaoSecaoVgx = <C extends { tipo: string }>(c: C): c is C & CartaoSecaoVgx =>
  c.tipo.startsWith('vgx-');
