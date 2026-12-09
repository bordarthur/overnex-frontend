// Cartões de Vendas no padrão visual M3.8 (prefixo vd-), mockup M3.6.4 (rp.html, #/demo/vendas). Entram na
// união `Cartao` de painel.ts; quem desenha é `src/screens/paineis/vendas/CartaoVendas.tsx`.
// Hoje escrito à mão; no futuro estes tipos serão gerados do OpenAPI da API.
// Como no resto do contrato, tudo vem pronto: número, status, texto, rótulo e nome de série. O front só
// formata os números pela unidade e desenha (escala, posição dos rótulos, largura das barras).

import type { LarguraCartao } from './painel';
import type { Status, Trecho, Unidade, Valor } from './visaoGeral';

/**
 * O que todo cartão grande de Vendas tem: o "i", a caixa explicativa e a regra do status. Não estende
 * `CartaoBase`: aqui `legenda` são os nomes das séries (um objeto), não a lista de marcas dos cartões antigos.
 */
interface CartaoVd {
  id: string;
  largura: LarguraCartao;
  titulo: string;
  // o "i" ao lado do título: 3 a 5 frases para quem não é da área
  explicacaoSimples?: string | null;
  // texto da caixa que abre ao clicar no título
  explicacao?: string | null;
  // "Como o status é dado:", na caixa
  regra?: string | null;
  // tela do link "Ver painel →" na caixa
  telaDestino?: string | null;
  // só o sinal de 15 px no canto (sem filete); sem status, o cartão é neutro
  status?: Status | null;
}

// ---------- Como o mês está andando ----------

/** Um trecho da régua do mês: vendido (azul cheio), projeção (listrado azul), falta (listrado vermelho). */
export interface TrechoRegua {
  estilo: 'real' | 'proj' | 'falta';
  // na escala de `max`
  de: number;
  ate: number;
  // legenda embaixo: o nome e o valor pronto, em negrito ("Vendido até hoje" · "R$ 2,18 mi")
  rotulo: string;
  valor: string;
}

/** Régua do mês (manual 5.9): do zero à supermeta. */
export interface ReguaMes {
  // o fim da barra (a supermeta)
  max: number;
  trechos: TrechoRegua[];
  // meta: traço laranja com o rótulo em cima; proj: traço azul curto com o rótulo embaixo
  marcas: { valor: number; rotulo: string; classe: 'meta' | 'proj'; lado: 'cima' | 'baixo' }[];
  // no fim da legenda, em cinza ("Supermeta R$ 7,59 mi")
  fim: string;
}

/** Acumulado do mês, um ponto por dia corrido (`dias` do cartão). */
export interface AcumuladoMes {
  // vendido acumulado até hoje; null depois de hoje
  realizado: (number | null)[];
  meta: number[];
  supermeta: number[];
  // projeção a partir de hoje; null antes
  previsto: (number | null)[];
  // o que precisa para bater a meta, a partir de hoje; null (o array inteiro) quando a projeção passa da meta
  necessario: (number | null)[] | null;
  // índice do dia de hoje em `dias`
  hoje: number;
  // valores prontos dos rótulos do fim das linhas e do ponto de hoje
  rotulos: { hoje: string; meta: string; supermeta: string; previsto: string };
}

/** Uma visão do cartão (a chave Valor / Volume). */
export interface VisaoAndamento {
  id: string;
  rotulo: string;
  // como formatar os números do gráfico (eixo e dica): brl, ou qtd com sufixo ("t")
  unidade: Unidade;
  casas?: number;
  sufixo?: string | null;
  regua: ReguaMes;
  acumulado: AcumuladoMes;
}

/** Um dia corrido do mês, no eixo do acumulado. */
export interface DiaCorrido {
  rotulo: string;
  semana: string;
  // false: fim de semana ou feriado (faixa cinza)
  util: boolean;
  // título da dica ("12/10 · seg · feriado")
  titulo: string;
}

export interface CartaoVdAndamento extends CartaoVd {
  tipo: 'vd-andamento';
  // a primeira é a padrão
  visoes: VisaoAndamento[];
  dias: DiaCorrido[];
  // nomes das séries, na legenda, nos rótulos do fim e na dica
  legenda: { realizado: string; meta: string; supermeta: string; previsto: string; necessario: string };
  // os nomes curtos do fim das linhas, no gráfico estreito (celular): "Meta", "Super", "Proj."
  legendaCurta?: { meta: string; supermeta: string; previsto: string } | null;
}

// ---------- Por que a meta escorrega ----------

export interface FatorMeta {
  nome: string;
  // filete e fundo do quadro (manual 5.10): o saudável fica neutro
  status: Status;
  // textos prontos
  projecao: string;
  meta: string;
  diferenca: string;
  // a diferença em cinza, sem seta (fator no ponto)
  neutro?: boolean | null;
  ruim?: boolean | null;
  // "×", antes do nome (do segundo fator em diante)
  operador?: string | null;
}

export interface CartaoVdFatores extends CartaoVd {
  tipo: 'vd-fatores';
  total: { rotulo: string; valor: Valor; delta: string; deltaRuim: boolean; curto: string };
  // a conta em cinza, entre o total e os quadros
  equacao: string;
  // os nomes das três colunas de cada quadro
  colunas: { projecao: string; meta: string; diferenca: string };
  fatores: FatorMeta[];
  conclusao: Trecho[];
}

// ---------- Ritmo por dia útil ----------

/** O dia aberto ao clicar na barra: os números e os produtos que mais venderam. */
export interface DetalheDia {
  titulo: string;
  texto: string;
  numeros: { rotulo: string; valor: string; status?: Status | null }[];
  itens: { colunas: string[]; linhas: string[][] };
}

export interface DiaUtil {
  rotulo: string;
  semana: string;
  // título da dica, pronto ("13/10 · ter · pós-feriado · falta vender")
  titulo: string;
  // vendido no dia; nos dias que faltam, a nova meta do dia
  valor: number;
  // meta do dia (com a sazonalidade); nos dias que faltam, a meta original
  meta: number;
  // só nos dias que já passaram: azul bateu, laranja abaixo
  status?: Status | null;
  futuro?: boolean | null;
  // nos dias que faltam: a nova meta subiu (listrado vermelho) ou não baixou (listrado cinza)
  subiu?: boolean | null;
  // o dia da semana em negrito no eixo ("pós-feriado", "fim do mês")
  marca?: string | null;
  detalhe?: DetalheDia | null;
}

export interface CartaoVdRitmo extends CartaoVd {
  tipo: 'vd-ritmo';
  dias: DiaUtil[];
  // a média vendida por dia até hoje: só na dica
  media?: { valor: number; rotulo: string } | null;
  // a nova meta subiu (vermelho) ou não (cinza): o rótulo de frase e a legenda
  subiu: boolean;
  // o rótulo de frase sobre os dias que faltam ("Nova meta: R$ 337 mil por dia, em média")
  rotulos: { necessario: string; hoje: string };
  legenda: {
    bateu: string;
    abaixo: string;
    novaMeta: string;
    metaDia: string;
    // na dica
    vendido: string;
    novaMetaDia: string;
    metaOriginal: string;
    media: string;
  };
  leitura: Trecho[];
}

// ---------- Os outros meses, no mesmo ponto ----------

export interface MesNoPonto {
  rotulo: string;
  mes?: string | null;
  // o mês corrente (a última coluna, em negrito; o resto do mês é a projeção listrada)
  atual?: boolean | null;
  // a data do ponto naquele mês ("09/10")
  ponto: string;
  ate: number;
  metaAte: number;
  pctAte: number;
  resto: number;
  precisava: number;
  pctResto: number;
  diasResto: number;
  statusAte: Status;
  statusResto: Status;
  fechou?: number | null;
  bateu?: boolean | null;
}

export interface ModoOutrosMeses {
  id: string;
  rotulo: string;
  tituloAte: string;
  // linha de apoio do bloco da esquerda ("% da meta até a data")
  apoioAte: string;
  tituloResto: string;
  meses: MesNoPonto[];
  atual: MesNoPonto;
  // o que falta vender agora: a linha vermelha tracejada do gráfico da direita
  falta: number;
  rotuloFalta: string;
  leituraAte: Trecho[];
  leituraResto: Trecho[];
}

export interface CartaoVdOutrosMeses extends CartaoVd {
  tipo: 'vd-outros-meses';
  modos: ModoOutrosMeses[];
  modoPadrao: string;
  legenda: {
    bateu: string;
    abaixo: string;
    projecao: string;
    meta: string;
    // na dica
    vendidoAte: string;
    metaAte: string;
    pctAte: string;
    vendidoResto: string;
    precisava: string;
    diasResto: string;
  };
}

// ---------- Linhas de produto ----------

export interface LinhaProduto {
  nome: string;
  receita: number;
  // participação, em %
  part: number;
  // diferença da participação contra a média de 3 meses, em p.p. (sempre cinza)
  difPart: number | null;
  // margem bruta, em %
  margem: number;
  // diferença da margem, em p.p.
  difMargem: number | null;
  // cor da diferença da margem: true vermelho (caiu), false azul (subiu), null cinza
  difMargemRuim: boolean | null;
}

export interface CartaoVdLinhas extends CartaoVd {
  tipo: 'vd-linhas';
  // os seis títulos: Linha, Receita, Part., vs 3 meses, Margem, vs 3 meses
  colunas: string[];
  linhas: LinhaProduto[];
  total: LinhaProduto;
  conclusao: Trecho[];
}

// ---------- Canais ----------

export interface CanalVenda {
  nome: string;
  // % da meta, pronto ("107%")
  pct: string;
  vendido: number;
  projecao: number;
  meta: number;
  // pronto, com o sinal ("−R$ 397 mil")
  diferenca: string;
  ruim: boolean;
  // "2 vendedores"
  vendedores: string;
}

export interface CartaoVdCanais extends CartaoVd {
  tipo: 'vd-canais';
  itens: CanalVenda[];
  legenda: {
    vendido: string;
    projecao: string;
    falta: string;
    meta: string;
    // depois do percentual ("107% da meta")
    daMeta: string;
    // a segunda linha de cada canal ("Vendido até hoje R$ 948 mil")
    vendidoAteHoje: string;
  };
  conclusao: Trecho[];
}

// ---------- Vendas nos últimos 12 meses ----------

export interface MesDoze {
  rotulo: string;
  valor: number;
  meta: number;
  // % da meta, pronto (na dica)
  pct: number;
  status: Status;
  // o mês corrente, na projeção (listrado na cor do status)
  projecao?: boolean | null;
  // só no bloco dos clientes: o ticket por cliente (a linha de cima)
  ticket?: number | null;
}

export interface CartaoVdDozeMeses extends CartaoVd {
  tipo: 'vd-doze-meses';
  vendas: { titulo: string; apoio?: string | null; meses: MesDoze[] };
  clientes: { titulo: string; apoio?: string | null; linha?: { nome: string } | null; meses: MesDoze[] };
  legenda: {
    bateu: string;
    abaixo: string;
    projecao: string;
    meta: string;
    realizado: string;
    pctMeta: string;
  };
}

// ---------- Participação ----------

export interface CartaoVdParticipacao extends CartaoVd {
  tipo: 'vd-participacao';
  rotulos: string[];
  // da maior (a destacada, embaixo, no cinza mais escuro) à menor; até 7, cada valor em % (somam 100)
  series: { nome: string; valores: number[] }[];
}

export type CartaoVendas =
  | CartaoVdAndamento
  | CartaoVdFatores
  | CartaoVdRitmo
  | CartaoVdOutrosMeses
  | CartaoVdLinhas
  | CartaoVdCanais
  | CartaoVdDozeMeses
  | CartaoVdParticipacao;

/** O cartão é de Vendas pelo prefixo do tipo. */
export const ehCartaoVendas = <C extends { tipo: string }>(c: C): c is C & CartaoVendas =>
  c.tipo.startsWith('vd-');
