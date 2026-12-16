// Cartões de Receber e pagar no padrão visual M3.8 (prefixo rp-; manual do padrão, seções 5.16 a 5.20,
// 6.10 e 6.11). Entram na união `Cartao` de painel.ts; quem desenha é
// `src/screens/paineis/receber-pagar/CartaoReceberPagar.tsx`.
// Hoje escrito à mão; no futuro estes tipos serão gerados do OpenAPI da API.
// Como no resto do contrato, tudo vem pronto: valores, percentuais, totais, status, textos e rótulos. O
// front só formata pela unidade e desenha (escala, posição, largura das barras).

import type { CaixaProximosDias, ItemVgx } from './padrao';
import type { LarguraCartao } from './painel';
import type { Status, Trecho, Unidade, Valor } from './visaoGeral';

/** Campos que todo cartão grande de Receber e pagar tem (título, "i", caixa explicativa). */
interface CartaoRpBase {
  id: string;
  largura: LarguraCartao;
  titulo: string;
  // vai na caixa explicativa (clicar no título)
  explicacao?: string | null;
  // o "i" ao lado do título: 3 a 5 frases para quem não é da área
  explicacaoSimples?: string | null;
  // "Como o status é dado:", na caixa
  regra?: string | null;
  // só o sinal no canto, na linha do título
  status?: Status | null;
  // tela do link "Ver painel →" na caixa
  telaDestino?: string | null;
}

/** Caixa nos próximos dias: a mesma cascata da Visão geral (`vgx-janelas`), com o "i" e a caixa. */
export interface CartaoRpCascata extends CaixaProximosDias {
  tipo: 'rp-cascata';
  largura: LarguraCartao;
}

// ---------- Contas a receber e a pagar (manual 5.16 e 5.17) ----------

/**
 * Tom de uma faixa de idade, igual na barra, no leque, nos quadros, no mês a mês e nas tabelas (manual
 * 1, regra 15): `c3` mais de 90 dias (vermelho cheio), `c2` 61 a 90 (vermelho a 78%), `c1` 31 a 60 (a
 * 55%), `warn` 1 a 30 (laranja), `ok` em compensação (azul) e `av` a vencer (azul a 38%).
 */
export type TomIdade = 'c3' | 'c2' | 'c1' | 'warn' | 'ok' | 'av';

/** Um pedaço da barra de idade, na ordem da barra: do mais velho ao a vencer. */
export interface FaixaIdade {
  id: string;
  // "Mais de 90 dias", "Em compensação", "A vencer"
  rotulo: string;
  // em reais
  valor: number;
  // % do em aberto: a largura do pedaço na barra (pedaço com valor tem pelo menos 12 px)
  pct: number;
  tom: TomIdade;
  // na dica do pedaço e do quadro ("0,8% da carteira", "menos de 0,1% do total")
  pctTexto: string;
  // embaixo do valor no quadro e dentro do a vencer ("0,8%", "89,8%")
  pctCurto: string;
  // ganha quadro (e faixa do leque); o a vencer fica só na barra, com o texto dentro
  quadro: boolean;
  // soma no vencido total: a chave abraça só estes quadros (o "em compensação" fica fora)
  vencido: boolean;
}

/** Um lado do cartão: a receber (à esquerda) ou a pagar (à direita). */
export interface LadoContas {
  id: string;
  // "Contas a receber"
  titulo: string;
  // "em aberto R$ 7,13 mi"
  total: string;
  // antes do total, com o losango: "só 59% lançado"; a regra vai na dica
  alerta?: { status: Status; texto: string; dica?: string | null } | null;
  faixas: FaixaIdade[];
  // a caixa embaixo dos quadros vencidos: "Vencido total", "7,4% da carteira · 64 clientes"
  vencido: { rotulo: string; valor: Valor; texto: string };
  leitura: Trecho[];
  maiores: MaioresSaldos;
}

/** Maiores saldos (manual 5.17): 6 linhas, pelo total, na ordem da API. */
export interface MaioresSaldos {
  titulo: string;
  // Cliente (ou Fornecedor) · Vencido · A vencer · Total · %
  colunas: string[];
  // à direita do título: "em R$" e, se alguma linha tem vencido, o quadradinho "tem vencido"
  legenda: { unidade: string; vencido: string };
  linhas: {
    nome: string;
    // em reais; null: sem título vencido (a linha fica neutra, com "—")
    vencido: number | null;
    aVencer: number;
    total: number;
    // % do em aberto
    pct: number;
  }[];
  // o traço da linha sem vencido
  vazio: string;
}

/** Contas a receber e a pagar: dois lados travados linha a linha (subgrid de 6 linhas). */
export interface CartaoRpLados extends CartaoRpBase {
  tipo: 'rp-lados';
  lados: LadoContas[];
}

// ---------- Prazos (manual 5.3, com minigráfico) ----------

/** A linha de números dos prazos médios, com o minigráfico de 6 meses embaixo de cada número. */
export interface CartaoRpPrazos {
  tipo: 'rp-prazos';
  id: string;
  largura: LarguraCartao;
  // nome da linha para o leitor de tela ("Prazos médios")
  rotulo: string;
  // "A receber" e "A pagar": entre os dois, o filete é o da borda
  grupos: { rotulo: string; itens: ItemVgx[] }[];
}

// ---------- Inadimplência por mês de vencimento e em 12 meses (manual 5.18) ----------

/** Tabela de safra: cada mês de vencimento medido na mesma idade (15, 30, 60 e 90 dias depois). */
export interface CartaoRpSafra extends CartaoRpBase {
  tipo: 'rp-safra';
  // "Mês de vencimento", "15 dias depois", "30 dias"...
  colunas: string[];
  // os 6 últimos meses de vencimento, o mais velho em cima
  linhas: {
    mes: string;
    // % do que venceu no mês que ainda estava em aberto naquela idade; `valor` null: o mês ainda não
    // chegou na idade (traço, sem pílula). O status é a comparação com a média de 12 meses na mesma
    // idade: saudável (azul) até a média, atenção (laranja) até 15% acima, crítico (vermelho) acima
    celulas: { valor: number | null; status: Status | null }[];
  }[];
  // o rodapé em cinza
  media: { rotulo: string; valores: number[] };
  // "—", e a dica dele ("Ainda não chegou nessa idade")
  vazio: string;
  vazioDica?: string | null;
  // os três quadradinhos, na ordem azul, laranja, vermelho
  legenda: { status: Status; rotulo: string }[];
  leitura: Trecho[];
}

/**
 * Série mês a mês em linha (Inadimplência em 12 meses, Dinheiro preso): os meses fechados em preto e o
 * último, o mês corrente, tracejado azul até o ponto vazado (manual 6.8).
 */
export interface SerieMensal {
  // "out-25" ... "out-26"
  rotulos: string[];
  // título da dica de cada ponto ("out-26 · até 12/10"); sem ele, o rótulo
  titulos?: string[] | null;
  valores: number[];
  unidade: Unidade;
  // casas do valor (o eixo vai sem casas)
  casas?: number | null;
  // nome da série na dica e no leitor de tela ("Vencido sobre a carteira")
  nome: string;
  // a média tracejada em cinza, com o rótulo de duas linhas no fim ("Média" / "5,9%")
  media?: { valor: number; nome: string; rotulo: string; nomeDica?: string | null } | null;
  // pontos marcados com o valor (o começo da série, o menor mês): vazados, com o rótulo em cima ou embaixo
  marcos?: { i: number; rotulo: string; embaixo?: boolean | null }[] | null;
  // a escala não desce abaixo deste valor (0 nos percentuais)
  piso?: number | null;
}

/** Legenda das séries mês a mês: o mês fechado, o mês corrente e, se houver, a média. */
export interface LegendaMensal {
  // "Fim do mês", "Mês fechado"
  fechado: string;
  // "Outubro, até 12/10"
  atual: string;
  media?: string | null;
}

/** A inadimplência no fim de cada mês, em 12 meses, ao lado da safra (meia largura, a mesma altura). */
export interface CartaoRpInad12 extends CartaoRpBase {
  tipo: 'rp-inad12';
  serie: SerieMensal;
  legenda: LegendaMensal;
  leitura: Trecho[];
}

// ---------- Idade dos vencidos mês a mês (manual 6.10) ----------

/** Colunas empilhadas por faixa de atraso, nos tons da barra de idade. */
export interface CartaoRpIdade extends CartaoRpBase {
  tipo: 'rp-idade';
  rotulos: string[];
  // de baixo (o mais novo, 1 a 30 dias) para cima (o mais velho); a legenda segue esta ordem
  series: {
    id: string;
    nome: string;
    tom: Exclude<TomIdade, 'ok' | 'av'>;
    // em reais, um por mês
    valores: number[];
    // % do vencido do mês, um por mês (na dica)
    participacoes: number[];
  }[];
  // o total vencido de cada mês, em cima da coluna
  totais: number[];
  // "Total vencido", na dica
  rotuloTotal: string;
  leitura: Trecho[];
}

// ---------- Ciclo de caixa (manual 6.11) ----------

/** Um trecho de uma régua do ciclo, de `de` a `ate` em dias (já calculados: o front não soma). */
export interface EtapaCiclo {
  // a cor: trânsito (laranja), estoque (cinza claro), recebimento (azul), pagamento (vermelho), preso
  // (tinta)
  tom: 'transito' | 'estoque' | 'recebimento' | 'pagamento' | 'preso';
  de: number;
  ate: number;
  // dentro da barra ("Estoque 20 d"); quando não cabe, `curto` ("20 d")
  rotulo: string;
  curto: string;
}

export interface CartaoRpCiclo extends CartaoRpBase {
  tipo: 'rp-ciclo';
  legenda: LegendaMensal;
  // à esquerda: as réguas em dias, de cima para baixo; a de baixo (dinheiro preso) ganha os fios
  // tracejados até as pontas das réguas de cima
  hoje: {
    titulo: string;
    // "trânsito + estoque + receber − pagar"
    apoio: string;
    linhas: { rotulo: string; etapas: EtapaCiclo[] }[];
    leitura: Trecho[];
  };
  // à direita: o dinheiro preso mês a mês
  mensal: { titulo: string; apoio: string; serie: SerieMensal; leitura: Trecho[] };
}

// ---------- Módulo Distribuidora (manual 5.19 e 5.20) ----------

/**
 * Separador entre os cartões universais e os do módulo: a pílula ("Módulo Distribuidora"), a frase e o
 * fio. Só vem, com os cartões depois dele, para quem tem o módulo.
 */
export interface CartaoRpModulo {
  tipo: 'rp-modulo';
  id: string;
  largura: LarguraCartao;
  rotulo: string;
  texto: string;
}

/** Quem cobrar hoje: os maiores vencidos, do maior para o menor. */
export interface CartaoRpCobrar extends CartaoRpBase {
  tipo: 'rp-cobrar';
  // linhas mostradas antes de "Ver todos"
  primeiras: number;
  // Cliente · Vencido · Atraso · Chance · Vendedor
  colunas: string[];
  // à direita do título: "Chance de receber:" e as três marcas (Alta, Média, Baixa)
  legenda: { rotulo: string; itens: { status: Status; rotulo: string }[] };
  linhas: {
    nome: string;
    // embaixo do nome, com o losango ("parou de comprar"); com ele, a linha tem o filete laranja
    motivo: string | null;
    // em reais
    vencido: number;
    // dias de atraso
    atraso: number;
    // "Alta", "Média", "Baixa", "sem histórico"
    chance: string;
    // sem status: sem histórico, sem sinal
    chanceStatus: Status | null;
    vendedor: string;
  }[];
  // "Ver todos os 20" e "Ver só os maiores"
  botoes: { todos: string; menos: string };
  leitura: Trecho[];
}

/** Clientes acima do limite de crédito. */
export interface CartaoRpLimite extends CartaoRpBase {
  tipo: 'rp-limite';
  // Cliente · Limite · Em aberto · Excesso
  colunas: string[];
  linhas: {
    nome: string;
    motivo: string | null;
    // em reais
    limite: number;
    aberto: number;
    excesso: number;
  }[];
  // linhas mostradas antes do botão, como no "Quem cobrar hoje"; sem ele, todas
  primeiras?: number | null;
  // "Ver todos os 23" e "Ver só os maiores"; sem eles, "Ver mais N" e "Ver menos"
  botoes?: { todos: string; menos: string } | null;
  // "Cliente sem limite cadastrado fica fora da lista."
  nota: string;
  leitura: Trecho[];
}

/** Os cartões de Receber e pagar. */
export type CartaoReceberPagar =
  | CartaoRpCascata
  | CartaoRpLados
  | CartaoRpPrazos
  | CartaoRpSafra
  | CartaoRpInad12
  | CartaoRpIdade
  | CartaoRpCiclo
  | CartaoRpModulo
  | CartaoRpCobrar
  | CartaoRpLimite;

/** O cartão é de Receber e pagar pelo prefixo do tipo. */
export const ehCartaoReceberPagar = <C extends { tipo: string }>(c: C): c is C & CartaoReceberPagar =>
  c.tipo.startsWith('rp-');
