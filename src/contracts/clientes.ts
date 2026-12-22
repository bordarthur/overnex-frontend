// Cartões de Clientes e atendimentos no padrão visual M3.8 (prefixo cl-), mockup Clientes M3.7.0
// (overnex-m3_7_0-08-clientes.html, #/demo/clientes). Entram na união `Cartao` de painel.ts; quem desenha é
// `src/screens/paineis/clientes/CartaoClientes.tsx`. O topo (4 cartões pequenos) é o `ItemVgx` de padrao.ts.
// Hoje escrito à mão; no futuro estes tipos serão gerados do OpenAPI da API.
// Como no resto do contrato, tudo vem pronto: número, percentual, status, texto, rótulo, a ordem das linhas
// e as faixas. O front só formata os números pela unidade e desenha (escala, largura das barras, posição
// dos rótulos, a cor de cada curva e o tom de cinza de cada faixa de ticket, pela posição na lista).

import type { LarguraCartao } from './painel';
import type { Status, Trecho, Unidade } from './visaoGeral';

/** O que todo cartão grande de Clientes tem (o mesmo de Vendas): o "i", a caixa explicativa e a regra. */
interface CartaoCl {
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
  // só o sinal de 15 px no canto; sem status, o cartão é neutro
  status?: Status | null;
}

/**
 * Série mês a mês em linha (manual 6.8): os meses fechados em preto, o último (o mês corrente) tracejado
 * em azul até o ponto vazado, e a referência (orçado em laranja ou média em cinza tracejado) com o rótulo
 * de duas linhas no fim.
 */
export interface SerieLinhaCl {
  // título do bloco ("Ticket médio por atendimento") e a linha de apoio à direita ("R$ por atendimento")
  titulo: string;
  apoio?: string | null;
  // nome da série na dica e no leitor de tela ("Ticket médio")
  nome: string;
  rotulos: string[];
  // título da dica de cada ponto ("out-26 · até 12/10"); sem ele, o rótulo
  titulos?: string[] | null;
  valores: number[];
  unidade: Unidade;
  // casas do valor e do eixo (1 nos itens por atendimento)
  casas?: number | null;
  // orçado (laranja, um valor por mês) ou média (cinza tracejado, o mesmo valor em todos)
  referencia?: {
    tipo: 'orcado' | 'media';
    // "Orçado", "Média": no fim da linha e na dica
    nome: string;
    valores: number[];
    // o valor pronto do fim da linha ("R$ 2.934", "5,1")
    rotulo: string;
  } | null;
  leitura: Trecho[];
}

// ---------- Atendimentos e ticket médio ----------

/** Um mês das colunas de atendimentos. */
export interface MesAtendimentos {
  rotulo: string;
  // fechado: o número do mês; o corrente: a projeção do mês inteiro
  valor: number;
  // o mês corrente: o realizado até hoje (azul cheio) e, de `ate` até `valor`, a projeção listrada
  atual?: boolean | null;
  ate?: number | null;
  // título da dica ("out-26 · este mês"); sem ele, o rótulo
  titulo?: string | null;
}

export interface CartaoClAtendTicket extends CartaoCl {
  tipo: 'cl-atend-ticket';
  atendimentos: {
    titulo: string;
    apoio?: string | null;
    meses: MesAtendimentos[];
    // a média de 12 meses, tracejada, com "Média" / `rotulo` no fim; null: sem a linha
    media?: { valor: number; nome: string; rotulo: string } | null;
    leitura: Trecho[];
  };
  ticket: SerieLinhaCl;
  // nomes da legenda e das linhas da dica
  legenda: {
    // "Outubro até hoje" (azul cheio)
    ate: string;
    // "Projeção" (listrado azul)
    projecao: string;
    // "Média de 12 meses"
    media?: string | null;
    // "Orçado" (linha laranja do ticket); sem ele, sai da legenda
    orcado?: string | null;
    // na dica: "Atendimentos" (mês fechado) e "Até 12/10" (o realizado do mês corrente)
    atendimentos: string;
    ateHoje: string;
  };
}

// ---------- Curva ABC ----------

/** Uma curva (A, B, C), na ordem: a primeira é a que mais vende. */
export interface ClasseAbc {
  id: string;
  // "Curva A"
  nome: string;
  // "Proteger", "Desenvolver", "Enxugar"
  acao: string;
  itens: number;
  // "62 itens"
  rotuloItens: string;
  // participações inteiras, que somam 100 em cada linha (itens, receita, margem)
  pctItens: number;
  pctReceita: number;
  // null: a fonte não tem custo nenhum; aí a linha `margem` não vem em `linhas` e o quadro fica sem o número
  pctMargem: number | null;
  texto: string;
  // o que mudou em 3 meses ("4 entraram e 2 saíram em 3 meses")
  mudou?: string | null;
  // o rótulo da zona em cima da curva de itens ("A · 62 itens"); em zona estreita, só o `id`
  zona: string;
  // o link do quadro, que abre a lista da curva ("Ver os 62 itens")
  link: string;
}

/**
 * O padrão de toda curva ABC (decisão de 16/12/2026): a dos itens, em Clientes, e a de clientes, na
 * Carteira. "Item" no código é o que a curva ordena; os nomes na tela (`rotulos`, `rotuloItens`, `zona`)
 * vêm da API ("Clientes", "214 clientes").
 */
export interface CartaoClAbc extends CartaoCl {
  tipo: 'cl-abc';
  classes: ClasseAbc[];
  // as três barras ligadas: Itens, Receita e Margem bruta, com o total pronto ("412 itens", "R$ 81,1 mi")
  linhas: { id: 'itens' | 'receita' | 'margem'; rotulo: string; total: string }[];
  // títulos e apoios dos dois blocos ("Quanto cada curva pesa" · "últimos 12 meses")
  blocos: {
    peso: { titulo: string; apoio?: string | null; leitura: Trecho[] };
    itens: { titulo: string; apoio?: string | null; leitura: Trecho[] };
  };
  // um ponto por item, do que mais vende ao que menos vende
  pareto: {
    nomes: string[];
    receitas: number[];
    // receita acumulada até o item, em % (0 a 100)
    acumulado: number[];
    // a curva de cada item, pelo `id` da classe ("A", "B", "C")
    classes: string[];
    // fim de cada curva menos a última: depois de quantos itens e o rótulo do ponto ("80%")
    cortes: { apos: number; rotulo: string }[];
    // ponto destacado ("10 primeiros: 52%"): depois de quantos itens e o texto
    destaque?: { apos: number; rotulo: string } | null;
  };
  // os nomes dos números de cada quadro e das linhas da dica
  rotulos: {
    // nos quadros: "Itens", "Receita", "Margem"
    itens: string;
    receita: string;
    margem: string;
    // na legenda e na dica: "Receita acumulada"; na dica: "Receita 12 meses"
    acumulado: string;
    receitaItem: string;
  };
}

// ---------- Itens da curva ----------

/** Um item da lista. */
export interface ItemCurva {
  // posição na fila da receita (1º é o que mais vende)
  rank: number;
  nome: string;
  // linha de produto, embaixo do nome
  linha: string;
  // receita de 12 meses, em R$
  receita: number;
  // receita acumulada até o item, em %
  acum: number;
  // margem bruta, em %; null: a fonte não tem custo para o item (mostra "—")
  margem: number | null;
  // receita mês a mês (12 meses), no minigráfico
  serie: number[];
  // variação contra os 3 meses anteriores, em %; null sem venda
  vs3: number | null;
  // texto no lugar da variação ("sem venda")
  semVenda?: string | null;
  // de onde veio ("veio da curva C"), embaixo do nome
  mudou?: string | null;
  // alerta: filete e losango, com o motivo embaixo do nome
  status?: Status | null;
  motivo?: string | null;
}

export interface CurvaItens {
  id: string;
  // na chave ("Curva A · 62")
  opcao: string;
  // título do cartão com a curva escolhida ("Itens da curva A")
  titulo: string;
  // embaixo do título: a ação em negrito e o resumo ("Proteger" · "62 itens, do que mais vende")
  acao: string;
  resumo: string;
  // quantos itens a curva tem de verdade (as linhas param em 300)
  total: number;
  // a ordem já vem pronta (a curva C, do que menos vende); no máximo 300 linhas
  linhas: ItemCurva[];
  // o botão de ver todos ("Ver todos os 62 itens" ou, acima de 300, "Ver os 300 primeiros"); sem ele,
  // a lista mostra o que veio
  verTodos?: string | null;
  leitura: Trecho[];
}

export interface CartaoClItens extends CartaoCl {
  tipo: 'cl-itens';
  // nome da chave para o leitor de tela ("Escolher a curva")
  rotuloChave: string;
  // a primeira é a padrão
  curvas: CurvaItens[];
  // os sete títulos: #, Item, Receita 12 meses, Acumulado, Margem, 12 meses, vs 3 meses
  colunas: string[];
  // linhas mostradas antes do "Ver todos"
  primeiras: number;
  // o botão que volta ("Mostrar só os 10 primeiros")
  verMenos: string;
  // à direita, embaixo do título ("receita e margem dos últimos 12 meses")
  periodo?: string | null;
}

// ---------- Movimento por dia da semana ----------

export interface DiaSemana {
  // curto ("Seg"), no gráfico estreito
  rotulo: string;
  // por extenso ("Segunda")
  nome: string;
  // média de atendimentos por dia nos últimos 3 meses (a barra) e nos 3 anteriores (o traço)
  valor: number;
  antes: number;
  // ticket médio do dia, em R$ (a linha de cima)
  ticket: number;
  // pronta ("−3,3%"), na dica
  variacao: string;
  // vem em todo dia com base de comparação: `saudavel` (barra azul) ou `atencao` (amarela); sem a base,
  // null (cinza)
  status?: Status | null;
}

export interface CartaoClDiaSemana extends CartaoCl {
  tipo: 'cl-dia-semana';
  dias: DiaSemana[];
  legenda: {
    // "Últimos 3 meses": na dica e, na legenda, a barra cinza (dia sem status)
    periodo: string;
    // o texto da barra azul (`saudavel`); sem ele, o azul fica fora da legenda
    acima?: string | null;
    // o texto da barra amarela (`atencao`)
    caiu: string;
    // "3 meses antes" (o traço)
    antes: string;
    // em cima da linha: "Ticket médio do dia"
    ticket: string;
    // na dica: "Variação", "Ticket médio" e o que vai depois do número ("por dia")
    variacao: string;
    ticketDica: string;
    porDia: string;
  };
  leitura: Trecho[];
}

// ---------- Faturamento por faixa de ticket ----------

export interface FaixaTicket {
  // "Até R$ 1.500"
  rotulo: string;
  // participação inteira nos atendimentos e no faturamento (cada uma soma 100)
  atendimentos: number;
  faturamento: number;
  // na dica: quantos atendimentos, quanto faturou (R$) e o ticket médio da faixa (R$)
  qtd: number;
  valor: number;
  ticket: number;
}

export interface CartaoClFaixas extends CartaoCl {
  tipo: 'cl-faixas';
  // à direita do título ("Últimos 3 meses · faixas pelo ticket médio (R$ 2.975)")
  periodo: string;
  // do menor ticket ao maior
  faixas: FaixaTicket[];
  // as duas barras: nome e total pronto ("6.975 atendimentos", "R$ 20,8 mi")
  barras: {
    atendimentos: { rotulo: string; total: string };
    faturamento: { rotulo: string; total: string };
  };
  // embaixo do número de cada quadro ("do faturamento", "dos atendimentos") e na dica
  rotulos: { doFaturamento: string; dosAtendimentos: string; ticket: string };
  leitura: Trecho[];
}

// ---------- Itens por atendimento e valor por item ----------

export interface CartaoClCesta extends CartaoCl {
  tipo: 'cl-cesta';
  itens: SerieLinhaCl;
  valorItem: SerieLinhaCl;
  // "Mês fechado", "Outubro, até 12/10", "Média de 12 meses"
  legenda: { fechado: string; atual: string; media?: string | null };
}

export type CartaoClientes =
  CartaoClAtendTicket | CartaoClAbc | CartaoClItens | CartaoClDiaSemana | CartaoClFaixas | CartaoClCesta;

/** O cartão é de Clientes pelo prefixo do tipo. */
export const ehCartaoClientes = <C extends { tipo: string }>(c: C): c is C & CartaoClientes =>
  c.tipo.startsWith('cl-');
