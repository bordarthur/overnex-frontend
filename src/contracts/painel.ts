// Contrato dos painéis por cartões: Vendas, Equipe comercial, Clientes e atendimentos, Carteira de
// clientes, Resultado, Receber e pagar, Fluxo de caixa, Pessoas, Estoque, Compras, Compra × preço e
// Logística.
// Hoje escrito à mão; no futuro estes tipos serão gerados do OpenAPI da API.
// Como na Visão geral, o front só desenha: todo número, status, texto, rótulo, média, projeção
// e diferença vem pronto. O front formata os números pela unidade e calcula só geometria
// (largura de barra, escala dos eixos), nunca regra de negócio.

import type { CartaoClientes } from './clientes';
import type { CartaoEquipe } from './equipe';
import type { CartaoFluxoCaixa } from './fluxoCaixa';
import type { EscopoSetor } from './negocios';
import type { ItemVgx } from './padrao';
import type { CartaoPessoas } from './pessoas';
import type { CartaoReceberPagar } from './receberPagar';
import type { CartaoVendas } from './vendas';
import type { Kpi, Status, Trecho, Unidade, Valor } from './visaoGeral';

export type { Kpi, Status, Trecho, Unidade, Valor };

/** Telas deste contrato. É também o caminho da rota: GET /api/telas/{tela}. */
export type TelaPainel =
  | 'vendas'
  | 'equipe-comercial'
  | 'clientes'
  | 'carteira'
  | 'resultado'
  | 'receber-pagar'
  | 'fluxo-caixa'
  | 'pessoas'
  | 'estoque'
  | 'compras'
  | 'compra-preco'
  | 'logistica';

/** Número a formatar pela unidade, ou texto já pronto quando não é um número só ("2 de 6"). */
export type Exibicao = Valor | string;

/** Número com rótulo: destaques do topo, apoios, estatísticas do mês, colunas dos fatores. */
export interface ItemValor {
  rotulo: string;
  valor: Exibicao;
  contexto?: string;
  status?: Status;
  // "+2,1%" em vez de "2,1%"
  comSinal?: boolean;
  // valores lado a lado ("R$ 1,21 mi · R$ 20 mil"), cada um inteiro; quando vem, a tela mostra estes no
  // lugar de `valor` (por enquanto só nas estatísticas do andamento do mês)
  partes?: Exibicao[] | null;
}

/**
 * Destaque ou apoio do topo do painel: o formato antigo (`ItemValor`) ou o do padrão visual M3.8
 * (`ItemVgx`, com `padrao: 'vgx'`), que desenha os cartões pequenos e a linha de números.
 */
export type ItemDestaque = ItemValor | ItemVgx;

/** Filtro próprio da tela (Canal, Supervisor...). O valor escolhido vai na consulta: ?{id}={opcao.id}. */
/** Opção de um filtro da tela. `grupo`, `sub` e `curvaA` só valem no seletor com busca. */
export interface OpcaoFiltro {
  id: string;
  rotulo: string;
  // seções em pílulas, itens em lista (o seletor do Compra × preço)
  grupo?: 'secao' | 'item' | null;
  // ao lado do rótulo, menor ("Bovinos", a seção do item)
  sub?: string | null;
  // o item está entre os que fazem 80% da receita (a chave "só os 80%" do seletor)
  curvaA?: boolean | null;
}

export interface FiltroPainel {
  id: string;
  rotulo: string;
  opcoes: OpcaoFiltro[];
  // id da opção padrão ("todos"); com ela escolhida, o parâmetro não vai na consulta
  padrao: string;
  // id do cartão que mostra este filtro como chave no cabeçalho ("Só lançados" e "Lançados +
  // provisões", no saldo projetado); sem ele, o chip fica na barra de filtros. Trocar refaz a
  // consulta da tela inteira, como qualquer filtro. Mais de um filtro pode morar no mesmo cartão
  // (Horizonte e Simular faturamento, na sugestão de compras): as chaves ficam lado a lado, na ordem.
  cartao?: string | null;
  // com `cartao`: a chave vira um seletor com busca, para muitas opções (a seção ou o item, no Compra ×
  // preço), com a chave opcional "só os itens da curva A"
  seletor?: { curvaA?: { rotulo: string; itens: number; total: number } | null } | null;
}

export interface Aviso {
  tom: 'info' | 'atencao';
  texto: Trecho[];
}

// ---------- gráficos ----------

/** Unidade dos números de um gráfico (eixo, rótulos e dica). */
export interface Escala {
  unidade: Unidade;
  casas?: number;
  // reais em milhares com casas, na dica (R$ 54,7 mil)
  casasMil?: number;
  // depois do número: "t", "clientes"
  sufixo?: string;
}

/**
 * Estilo de uma barra. Status (saudavel, atencao, critico) só quando a cor quer dizer status;
 * as séries neutras vão do mais escuro ao mais claro; `fantasma` é contorno tracejado (o que falta
 * fazer) e `projecao`, o mês ainda em curso.
 */
export type EstiloBarra =
  | Status
  | 'serie'
  | 'serie-media'
  | 'serie-clara'
  | 'fantasma'
  | 'projecao'
  // cores de série do mockup, fora de status (financiamentos, admissões, desligamentos)
  | 'serie-azul'
  | 'serie-laranja';

export interface GraficoBarras extends Escala {
  tipo: 'barras';
  grupos: {
    rotulo: string;
    // título da dica; sem ele, o rótulo
    titulo?: string;
    barras: { nome: string; valor: number; estilo: EstiloBarra }[];
  }[];
  // linhas horizontais: `media` cinza tracejada, `minimo` laranja (o necessário)
  referencias?: { nome: string; valor: number; estilo: 'media' | 'minimo' }[];
  // valor escrito em cima de cada barra
  rotulosNasBarras?: boolean;
}

/** Barras contra uma referência (traço sobre a barra) e uma linha percentual em cima. */
export interface GraficoCombo extends Escala {
  tipo: 'combo';
  nomes: { valor: string; referencia?: string; linha?: string };
  pontos: {
    rotulo: string;
    titulo?: string;
    valor: number;
    referencia?: number;
    // sem `cor`: atenção ou crítico pinta a coluna de laranja; o resto, de azul
    status?: Status;
    // cor da coluna, fora de status; quando vem, vale ela (Compras: acima da régua em azul, pedido do
    // usuário em 11/12/2026)
    cor?: 'azul' | 'laranja' | null;
    linha?: number;
  }[];
  escalaLinha?: Escala;
}

// 'projecao': a linha azul tracejada do que ainda vai acontecer (o saldo projetado do Fluxo de caixa)
export type EstiloLinha = 'principal' | 'secundaria' | 'pontilhada' | 'projecao';

export interface GraficoLinhas extends Escala {
  tipo: 'linhas';
  rotulos: string[];
  // título da dica de cada ponto; sem ele, o rótulo
  titulos?: string[];
  series: {
    nome: string;
    // null: sem valor naquele ponto (vendedor que ainda não tinha entrado)
    valores: (number | null)[];
    estilo: EstiloLinha;
    area?: boolean;
    // um status por ponto, na ordem de `valores` (o saldo projetado): cada trecho da linha fica na cor do
    // ponto em que termina, e o ponto marcado, na do próprio status; sem ele, a cor do `estilo`
    statusPontos?: (Status | null)[] | null;
    // rótulo no fim da linha
    rotuloFim?: string;
  }[];
  // linha tracejada horizontal: `media` cinza, com o rótulo à direita (padrão); `minimo` laranja,
  // com o rótulo à esquerda (o caixa mínimo)
  referencia?: { valor: number; rotulo: string; estilo?: 'media' | 'minimo' | null };
  // pontos marcados, com o texto pronto
  marcadores?: { serie: number; i: number; rotulo: string }[];
  // inclui este valor na escala (ex.: 0)
  piso?: number;
}

/**
 * Barras empilhadas; as cores seguem a ordem das séries (até 7). A paleta `atraso` vai do amarelo
 * ao vermelho (faixas de atraso, da mais nova para a mais velha; até 5 séries).
 */
export interface GraficoEmpilhado extends Escala {
  tipo: 'empilhado';
  paleta?: 'series' | 'atraso';
  rotulos: string[];
  series: { nome: string; valores: number[] }[];
  // valor escrito dentro de cada parte (quando cabe)
  rotulosNasBarras?: boolean;
  // total escrito em cima de cada pilha, um por rótulo
  totais?: number[];
}

/**
 * Cascata (da receita ao lucro, do orçado ao realizado). Cada barra vai de `de` a `ate`, já
 * calculados: o front não soma nada. `total` é a barra cheia; `positivo` ajudou, `negativo` atrapalhou.
 */
export interface GraficoCascata extends Escala {
  tipo: 'cascata';
  passos: {
    rotulo: string;
    de: number;
    ate: number;
    valor: number;
    estilo: 'total' | 'positivo' | 'negativo';
  }[];
  // início da escala, para mostrar diferenças pequenas (a ponte do EBITDA começa em 480 mil)
  piso?: number;
}

export interface GraficoDispersao {
  tipo: 'dispersao';
  eixoX: Escala & { rotulo: string };
  eixoY: Escala & { rotulo: string };
  // linhas de corte (medianas), já calculadas
  corteX?: number;
  corteY?: number;
  quadrantes?: {
    posicao: 'superior-esquerdo' | 'superior-direito' | 'inferior-esquerdo' | 'inferior-direito';
    rotulo: string;
  }[];
  pontos: {
    nome: string;
    x: number;
    y: number;
    // área da bolha proporcional a este valor
    tamanho: number;
    status?: Status;
    // escreve o nome ao lado da bolha
    rotular?: boolean;
    dica: ItemValor[];
  }[];
}

/** Acumulado do mês dia a dia, em degraus: plano nos dias sem venda. */
export interface GraficoDegraus extends Escala {
  tipo: 'degraus';
  dias: {
    rotulo: string;
    // "13/10 · ter"
    titulo: string;
    util: boolean;
    // rótulo aparece no eixo (e no celular, só os `eixoCurto`)
    eixo?: boolean;
    eixoCurto?: boolean;
  }[];
  series: {
    nome: string;
    estilo: 'realizado' | 'projecao' | 'meta' | 'supermeta';
    valores: (number | null)[];
    rotuloFim?: string;
    rotuloFimCurto?: string;
  }[];
  hoje?: { indice: number; rotulo: string };
  // traço vermelho no fim: da projeção até a meta
  falta?: { de: number; ate: number };
}

/**
 * Quem entrou e quem saiu, mês a mês (clientes da carteira): `entraram` para cima, `sairam` para baixo
 * (vem positivo; o desenho põe para baixo) e a linha do `saldo`, pronto da API. As cores são as das
 * admissões e dos desligamentos (azul e laranja, fora de status); o saldo em grafite.
 */
export interface GraficoEntraSai extends Escala {
  tipo: 'entra-sai';
  nomes: { entraram: string; sairam: string; saldo: string };
  pontos: { rotulo: string; titulo?: string; entraram: number; sairam: number; saldo: number }[];
}

/**
 * Preço e custo mês a mês, com a faixa da margem embaixo, em escala própria. `variacao`: % acumulado
 * desde o primeiro ponto (a seção, a empresa), com a área da alta do custo que não foi para o preço;
 * `reais`: R$ (o item), com a área da margem por kg entre as linhas. O ponto `parcial` (o mês aberto)
 * fica tracejado. Preço em azul e custo em laranja, cores de série; a margem em grafite.
 */
export interface GraficoPrecoCusto extends Escala {
  tipo: 'preco-custo';
  modo: 'variacao' | 'reais';
  nomes: { preco: string; custo: string; margem: string };
  escalaMargem: Escala;
  // linha tracejada na faixa da margem ("média de 12 meses: 34,7%")
  referenciaMargem?: { valor: number; rotulo: string } | null;
  // embaixo do último rótulo, quando ele é o mês aberto ("até 12/10")
  parcial?: string | null;
  pontos: {
    rotulo: string;
    titulo?: string;
    preco: number;
    custo: number;
    margem: number;
    parcial?: boolean | null;
  }[];
}

/**
 * Prazo de entrega mês a mês: barras 100% empilhadas por faixa de prazo (de baixo para cima, na ordem
 * de `faixas`), com a linha do "% no prazo" numa faixa própria em cima. O mês `parcial` fica claro e
 * hachurado, com a `marca` embaixo do rótulo ("até 12/10").
 */
export interface GraficoPrazo extends Escala {
  tipo: 'prazo';
  // a cor de cada faixa: as do prazo em azul (forte e claro), depois âmbar e vermelho
  faixas: { id: string; nome: string; estilo: 'saudavel' | 'saudavel-claro' | 'atencao' | 'critico' }[];
  // "No prazo"
  linha: { nome: string };
  // o nome do número de entregas, na dica ("Entregas")
  rotuloEntregas?: string | null;
  pontos: {
    rotulo: string;
    titulo?: string;
    // um por faixa, em %, somando 100
    valores: number[];
    // o % no prazo
    linha: number;
    entregas?: number | null;
    parcial?: boolean | null;
    marca?: string | null;
  }[];
}

export type Grafico =
  | GraficoPrazo
  | GraficoPrecoCusto
  | GraficoBarras
  | GraficoCombo
  | GraficoLinhas
  | GraficoEmpilhado
  | GraficoDispersao
  | GraficoDegraus
  | GraficoCascata
  | GraficoEntraSai;

export type MarcaLegenda =
  | 'linha'
  | 'linha-clara'
  | 'pontilhada'
  | 'media'
  | 'minimo'
  | 'quadrado-escuro'
  // o tom da barra `serie-media`
  | 'quadrado-medio'
  | 'quadrado-claro'
  // os tons das barras `serie-azul` e `serie-laranja` (ou `atencao`: o "Lançado" do pago contra lançado)
  | 'quadrado-azul'
  | 'quadrado-laranja'
  // o farol das barras (estoque real contra ideal) e o traço do ideal
  | 'quadrado-saudavel'
  | 'quadrado-atencao'
  | 'quadrado-critico'
  | 'traco'
  // as bolhas da dispersão: sem status (grafite) e em atenção
  | 'ponto'
  | 'ponto-atencao'
  | 'ponto-critico'
  | 'ponto-saudavel'
  // preço (azul) e custo (laranja), cores de série; o mês aberto, tracejado
  | 'linha-azul'
  | 'linha-laranja'
  | 'linha-tracejada'
  // a alta do custo não repassada (laranja claro) e a margem por kg (cinza)
  | 'area-alta'
  | 'area-margem'
  // o azul claro (D+1 no prazo) e o mês parcial hachurado (o prazo de entrega)
  | 'quadrado-saudavel-claro'
  | 'hachura';

/**
 * Tons das faixas de saúde do estoque, que também pintam a barra pequena das listas: o vermelho
 * cheio e o claro (zerado e abaixo do ideal), o azul (o ideal, fora da saúde desde 15/12/2026) e o laranja
 * e o escuro (excesso e parado).
 */
export type EstiloFaixa = 'critico' | 'critico-claro' | 'saudavel' | 'atencao' | 'atencao-escura';

/**
 * Atalho para outra tela do app ("Ver sugestão de compra em Compras →"), pelo trecho da rota. O front
 * só mostra se a tela existe nele e está em `telas` da sessão.
 */
export interface LinkTela {
  rotulo: string;
  tela: string;
}

// ---------- cartões ----------

/** Colunas da grade de 12 que o cartão ocupa. */
export type LarguraCartao = 4 | 5 | 6 | 7 | 8 | 12;

export interface CartaoBase {
  id: string;
  // colunas da grade de 12
  largura: LarguraCartao;
  titulo: string;
  subtitulo?: string;
  // pílula de status ao lado do título
  status?: Status;
  legenda?: { nome: string; marca: MarcaLegenda }[];
  // caixa de destaque no fim do cartão
  chamada?: { status: Status; texto: Trecho[] };
  nota?: string;
  // o que o gráfico mostra e como ler, em linguagem simples; com ele, o título ganha o botão "i"
  explicacao?: string;
  // 'vgx': o cabeçalho do padrão visual M3.8 (título em Saira que abre a caixa com a explicação, o "i",
  // legenda e chaves à direita, subtítulo embaixo); ausente: o cabeçalho de sempre
  cabecalho?: 'vgx' | null;
}

/** Régua do mês, estatísticas do mês e o acumulado dia a dia (com uma visão por unidade: valor, volume). */
export interface CartaoAndamentoMes extends CartaoBase {
  tipo: 'andamento-mes';
  regua: {
    trechos: {
      estilo: 'realizado' | 'projecao' | 'falta';
      rotulo: string;
      de: number;
      ate: number;
      // o número da legenda ("+R$ 4,36 mi")
      valor: Valor;
      comSinal?: boolean;
    }[];
    marcas: { rotulo: string; valor: number; secundaria?: boolean }[];
  };
  estatisticas: ItemValor[];
  visoes: { id: string; rotulo: string; grafico: GraficoDegraus }[];
}

/** Decomposição de um total em fatores (clientes × pedidos × ticket), com o fator que mais pesa marcado. */
export interface CartaoFatores extends CartaoBase {
  tipo: 'fatores';
  total: ItemValor;
  fatores: { nome: string; operador?: string; colunas: ItemValor[]; causa?: boolean }[];
  conclusao?: Trecho[];
}

export interface ItemContraMeta {
  nome: string;
  // "Varejo · novo, 3º mês"
  detalhe?: string;
  status: Status;
  atingimento: Valor;
  realizado: Valor;
  meta: Valor;
  diferenca?: Valor;
  diferencaRuim?: boolean;
  // linha de rodapé do item ("Vendido até hoje R$ 948 mil", "2 vendedores")
  detalhes?: string[];
}

/** Lista de barras contra a meta de cada item: blocos (canais) ou ranking (vendedores). */
export interface CartaoContraMeta extends CartaoBase {
  tipo: 'contra-meta';
  layout: 'blocos' | 'ranking';
  // "Projeção"
  rotuloRealizado: string;
  // "meta", escrito no traço
  rotuloMeta: string;
  itens: ItemContraMeta[];
  // mostra só os primeiros itens, na ordem da API, com o botão "Ver mais" para o resto
  limite?: number | null;
}

export interface Celula {
  valor?: Exibicao;
  // segunda linha, menor
  sub?: string;
  comSinal?: boolean;
  // ▲ ou ▼ antes do número, pelo sinal
  seta?: boolean;
  // cor do texto
  tom?: Status | 'apagado';
  // fundo de farol
  fundo?: Status;
  // pílula de status; com rótulo, o texto é o da API ("Alta", "Média", "Baixa")
  pill?: Status | { status: Status; rotulo: string };
  negrito?: boolean;
  // etiqueta pequena depois do texto ("rampa")
  etiqueta?: string;
  // cor da etiqueta: azul (padrão, "rampa") ou vermelha ("vencido", "parou de comprar"), como no mockup
  tomEtiqueta?: 'azul' | 'vermelho' | null;
  // pílula escura antes do texto (o mês, na semana a semana)
  marca?: string | null;
  // a Classe BCG do produto: a bolinha na cor do quadrante e o nome (as listas do Estoque)
  quadrante?: { id: IdQuadranteBcg; rotulo: string } | null;
  // barra pequena embaixo do número ("dinheiro preso"): a proporção (0 a 1) contra o maior da lista
  barra?: { proporcao: number; estilo: EstiloFaixa } | null;
  // atalho depois do conteúdo ("Comprar →"), com a mesma regra de `LinkTela`
  link?: LinkTela | null;
  // valor para ordenar a coluna: número ou texto, sem formatar. Se alguma célula da coluna tem, a coluna
  // ordena só por ele; sem ele, pelo número do `valor` ou pelo texto. Pílula sem número (farol,
  // "Chance") só ordena com ele.
  ordem?: number | string | null;
  // quadradinho antes do texto, na cor de um segmento da Matriz RFV ("Campeões")
  amostra?: EstiloSegmento | null;
}

/** Um filtro de lista suspensa da tabela, pelo texto das células de uma coluna. */
export interface FiltroTabela {
  // a posição da coluna, a partir de 0
  coluna: number;
  // "Vendedor"
  rotulo: string;
  // a opção que mostra tudo ("Todos os vendedores")
  todos: string;
}

export interface CartaoTabela extends CartaoBase {
  tipo: 'tabela';
  // calor: células coloridas e centralizadas (atingimento mês a mês). tendencia: para ler a tendência,
  // não número a número: números curtos (6,64 mi, 26 d) e farol claro, sem negrito (tabela financeira).
  // listrada: linhas alternadas em cinza (semana a semana)
  variante?: 'padrao' | 'compacta' | 'calor' | 'tendencia' | 'listrada';
  colunas: {
    rotulo: string;
    alinhar?: 'esquerda' | 'direita' | 'centro';
    ocultarNoCelular?: boolean;
    // false: o cabeçalho não ordena esta coluna. Sem ele, ordena quando as células têm o que ordenar
    // (o `ordem`, o número do `valor` ou o texto; decisão de 04/12/2026). Clicar de novo inverte.
    ordenavel?: boolean | null;
  }[];
  // status da linha pinta o fundo dela; separar: traço grosso em cima (outro mês começa)
  linhas: { status?: Status; separar?: boolean | null; celulas: Celula[] }[];
  // false: a tabela fica na ordem da API, sem ordenar pelo cabeçalho e sem busca (a ordem é o sentido
  // dela: as safras, os indicadores fixos, o acumulado). As variantes `tendencia` e `listrada` já
  // ficam assim.
  ordenar?: boolean | null;
  // o campo de busca ("Procurar cliente"); sem ele, a tabela com mais de 8 linhas ganha "Procurar na
  // tabela". A busca olha o texto que as células mostram.
  busca?: { rotulo: string } | null;
  // listas suspensas pelo texto de uma coluna ("Vendedor"): as opções são os textos diferentes dela
  filtros?: FiltroTabela[] | null;
  vazio?: string;
  // Chave "Mostrar nomes": a API só manda para quem pode ver dado nominal (perfil de RH). Ligada, o
  // front pede a tabela de uma linha por pessoa em GET /api/telas/{tela}/cartoes/{id}/nomes.
  nomes?: { rotulo: string } | null;
  // mostra só as primeiras linhas, com o botão para ver todas (as listas do Estoque: 10)
  limite?: number | null;
  // texto embaixo da tabela ("Mais 23 produtos abaixo do mínimo fora dos principais.")
  rodape?: Trecho[] | null;
  // atalho no cabeçalho do cartão ("Ver sugestão de compra em Compras →")
  link?: LinkTela | null;
}

/** Uma linha do "Estoque real contra ideal": seção, família ou produto, com o nível de baixo. */
export interface ItemRealIdeal {
  id: string;
  nome: string;
  // segunda linha ("ideal de 15 dias", "4 produtos", "cobertura 2,0 dias · ideal 15")
  sub: string;
  // em reais, a custo
  real: number;
  ideal: number;
  // embaixo do valor: "+R$ 570 mil · 1,5×", "abaixo do mínimo", "zerado"
  diferenca: string;
  // a cor da barra e do texto: saudável até o ideal, atenção até 1,5×, crítico acima disso ou abaixo do mínimo
  status: Status;
  // a linha "Outros produtos da seção": apagada e sem abrir
  outros?: boolean | null;
  // embaixo do valor, só quando tudo no item é vendido a peso ("57.060 kg"); null: sem a linha
  quantidade?: string | null;
  // o nível de baixo (as famílias da seção, os produtos da família); null: não abre
  itens: ItemRealIdeal[] | null;
  // o subtítulo do cartão com este item aberto
  subtituloAberto?: string | null;
}

/** Estoque real contra o ideal, com o traço do ideal em cada barra e a abertura por nível. */
export interface CartaoRealIdeal extends CartaoBase {
  tipo: 'real-ideal';
  escala: Escala;
  // o primeiro nível (as seções), do maior desvio para o menor
  itens: ItemRealIdeal[];
  // o primeiro passo da trilha ("Todas as seções")
  rotuloRaiz: string;
  // ids do caminho aberto de início (com o filtro Seção, a seção dele); null: fechado
  aberto?: string[] | null;
}

/** Uma faixa da saúde do estoque (zerado, abaixo do ideal, excesso, parado). */
export interface FaixaSaude {
  id: string;
  rotulo: string;
  // "sem saldo", "menos que os dias ideais"
  sub: string;
  estilo: EstiloFaixa;
  // "38 produtos"
  produtos: Exibicao;
  // null: "—" (o zerado não tem valor)
  valor: Valor | null;
}

/** Onde está cada produto: a barra empilhada por produtos e as faixas por grupo, com o valor. */
export interface CartaoSaudeEstoque extends CartaoBase {
  tipo: 'saude-estoque';
  // a largura de cada parte é `valor` sobre a soma das partes. Desde 15/12/2026, só "Em produtos": na
  // barra "Em valor", um item caro (o bovino) tomava a barra inteira; o valor de cada grupo fica na lista
  barras: { rotulo: string; total: Exibicao; partes: { faixa: string; valor: number }[] }[];
  // "Crítico" e "Excesso" (os dois grupos do Power BI da PJ, desde 15/12/2026)
  grupos: { rotulo: string; faixas: FaixaSaude[] }[];
}

/** Resposta de GET /api/telas/{tela}/cartoes/{id}/nomes: a tabela de uma linha por pessoa. */
export interface TabelaNomes {
  // no lugar do subtítulo do cartão ("Uma linha por pessoa.")
  subtitulo?: string | null;
  colunas: CartaoTabela['colunas'];
  linhas: CartaoTabela['linhas'];
  vazio?: string | null;
  // como no cartão `tabela`
  busca?: CartaoTabela['busca'];
  filtros?: CartaoTabela['filtros'];
}

/** Cartões de destaque lado a lado ("Mais vendas", "Precisa de apoio"). */
export interface CartaoDestaques extends CartaoBase {
  tipo: 'destaques';
  itens: { categoria: string; titulo: string; texto: string; status: Status }[];
}

export interface GraficoNoCartao {
  titulo?: string;
  nota?: string;
  grafico: Grafico;
  // índice da paleta das séries (0 a 6, a mesma do empilhado): pinta as barras e o quadradinho do
  // título, como no mockup (cada setor na cor dele, em "Cada setor, mês a mês")
  cor?: number | null;
  // gráfico mais alto que o padrão (o saldo projetado, sozinho num cartão de 12 colunas)
  alto?: boolean | null;
}

/**
 * Um ou mais gráficos lado a lado, cada um com título e nota opcionais. Com `visoes`, o cartão ganha
 * uma chave (Todos, Logística...) e desenha só os gráficos da visão escolhida; aí `graficos` vem vazio.
 */
export interface CartaoGraficos extends CartaoBase {
  tipo: 'graficos';
  // gráficos por linha quando há mais de um (padrão 2)
  colunas?: 2 | 3;
  graficos: GraficoNoCartao[];
  // nome da chave, para leitor de tela ("Setor")
  rotuloVisoes?: string;
  // a primeira é a padrão; a nota fica embaixo dos gráficos
  visoes?: { id: string; rotulo: string; graficos: GraficoNoCartao[]; nota?: Trecho[] }[];
  // quadros lado a lado embaixo dos gráficos ("Próximos 30 dias: 58% da média paga"); sem status, cinza
  quadros?: QuadroCartao[];
  // texto com destaques no fim do cartão, antes da nota
  rodape?: Trecho[];
}

export interface QuadroCartao {
  // linha pequena de cima ("Próximos 30 dias")
  rotulo: string;
  // o número em texto, em negrito ("58% da média paga")
  titulo: string;
  texto: string;
  status?: Status | null;
}

/** Pares de barras por faixa (participação nos atendimentos e na receita). */
export interface CartaoFaixas extends CartaoBase {
  tipo: 'faixas';
  // as duas séries, na ordem das barras (a primeira clara, a segunda escura)
  series: [string, string];
  linhas: { rotulo: string; valores: [number, number] }[];
  escala: Escala;
  // mostra só os primeiros itens, na ordem da API, com o botão "Ver mais" para o resto
  limite?: number | null;
}

/** Matriz de contagens (curva de receita × curva de margem). */
export interface CartaoMatriz extends CartaoBase {
  tipo: 'matriz';
  linhas: string[];
  colunas: string[];
  // status pinta a célula; sem ele, cinza na intensidade do valor
  valores: { valor: number; status?: Status }[][];
}

export interface LinhaDre {
  id: string;
  // código da conta no plano ("100.01"); subtotais não têm. Não aparece na tela (decisão de 30/10/2026)
  codigo?: string;
  nome: string;
  // 0 = subtotal (Receita líquida, Lucro bruto...); 1 a 3 = níveis do plano de contas
  nivel: 0 | 1 | 2 | 3;
  // id da linha de cima na árvore
  pai?: string;
  // a última linha (Lucro líquido final), em destaque escuro
  final?: boolean;
  realizado: number;
  percentualReceitaBruta: number;
  comparacao: number;
  diferenca: number;
  diferencaPercentual: number | null;
  // cor do texto da diferença (melhor ou pior que a comparação)
  tomDiferenca?: Status;
  // fundo de farol na diferença (desvio grande)
  destacarDiferenca?: boolean;
  status: Status;
  // esta linha ou alguma abaixo dela fora de "saudavel": é o que fica com "Só desvios"
  comDesvio: boolean;
  // últimos 6 meses, em reais (brl) ou em % da receita bruta (pct), como a API escolher para a conta;
  // a unidade aparece ao lado da faísca ("$" ou "%")
  tendencia: { realizado: number[]; comparacao: number[]; unidade?: 'brl' | 'pct' };
}

/** DRE em árvore: abre por nível, filtra os desvios e mostra a tendência de cada conta. */
export interface CartaoDre extends CartaoBase {
  tipo: 'dre';
  // cabeçalho da primeira coluna ("Conta (R$ mil)") e da comparação ("Orçado", "Agosto")
  rotuloConta: string;
  rotuloComparacao: string;
  escala: Escala;
  nivelInicial: 1 | 2 | 3;
  // níveis que a chave oferece
  niveis: (1 | 2 | 3)[];
  // na ordem de exibição, com os subtotais
  linhas: LinhaDre[];
  rodape?: string[];
}

export interface LinhaArvoreMensal {
  id: string;
  nome: string;
  // 0 = subtotal (Saldo inicial, geração de cada seção, Saldo final); 1 a 4 = níveis da árvore
  // (no fluxo de caixa: 1 = Entradas e Saídas da seção; 2 a 4 = os níveis do plano de contas)
  nivel: 0 | 1 | 2 | 3 | 4;
  // id da linha de cima na árvore
  pai?: string;
  // a última linha (Saldo final), em destaque escuro
  final?: boolean;
  // um por coluna, na ordem de `colunas`; null: mês sem movimento (célula vazia)
  valores: (number | null)[];
  // fundo de farol de cada célula, na ordem de `colunas`
  fundos?: (Status | null)[];
}

/** Árvore de contas com uma coluna por mês (fluxo de caixa realizado): abre por nível. */
export interface CartaoArvoreMensal extends CartaoBase {
  tipo: 'arvore-mensal';
  // cabeçalho da primeira coluna ("Conta (R$)")
  rotuloConta: string;
  // `total`: a coluna do período inteiro (acumulado), separada dos meses
  colunas: { rotulo: string; titulo?: string; total?: boolean }[];
  escala: Escala;
  nivelInicial: 1 | 2 | 3 | 4;
  // níveis que a chave oferece
  niveis: (1 | 2 | 3 | 4)[];
  // na ordem de exibição, com os subtotais
  linhas: LinhaArvoreMensal[];
  rodape?: string[];
}

/** Uma barra dividida em partes (ponto de equilíbrio e folga), com a escala e um texto. */
export interface CartaoBarraPartes extends CartaoBase {
  tipo: 'barra-partes';
  // proporções somam 1; `dica`: o texto pronto ao passar o mouse ou focar a parte (o Resultado, padrão
  // M3.8: "Ponto de equilíbrio · R$ 4.720.000 · 69% da receita líquida"); sem ela, a parte não tem dica
  partes: { rotulo: string; proporcao: number; estilo: 'serie-clara' | Status; dica?: string | null }[];
  escala: { inicio: string; fim: string };
  texto?: Trecho[];
}

/** Grupos de contas com o desvio de cada uma (pioram e melhoram o resultado). */
export interface CartaoDesvios extends CartaoBase {
  tipo: 'desvios';
  escala: Escala;
  grupos: { titulo: string; status: Status; itens: { nome: string; detalhe?: string; valor: number }[] }[];
}

/** Janelas de dias lado a lado (próximos 7, 15 e 30 dias), com um alerta opcional ao fim. */
export interface CartaoJanelas extends CartaoBase {
  tipo: 'janelas';
  janelas: {
    titulo: string;
    status?: Status;
    linhas: {
      rotulo: string;
      valor: Valor;
      tom?: Status;
      // cor do número fora de status, como no mockup: azul o que entra, vermelho o que sai
      cor?: 'entra' | 'sai' | null;
      comSinal?: boolean;
      // total: com linha em cima; saldo: com o fundo do status da janela
      tipo?: 'total' | 'saldo';
    }[];
  }[];
  alerta?: { etiqueta: string; texto: Trecho[]; rodape?: string };
}

/** Os dois lados de uma visão (contas a receber × contas a pagar). */
export interface CartaoDoisLados extends CartaoBase {
  tipo: 'dois-lados';
  lados: {
    titulo: string;
    // "em aberto: R$ 7,13 mi"
    total: string;
    // etiqueta de qualidade do dado ao lado do total
    alerta?: string;
    kpis: Kpi[];
    // faixas de idade dos títulos, na barra com fitas até os quadros; participacao em % do total do lado.
    // soNaBarra: a faixa fica só na barra, com o rótulo dentro, sem quadro embaixo (o a vencer)
    idade: {
      rotulo: string;
      valor: Valor;
      participacao: number;
      status?: Status;
      soNaBarra?: boolean | null;
    }[];
    // depois do percentual de cada faixa ("da carteira", "do total"); sem ele, só o número
    rotuloParticipacao?: string | null;
    observacao?: Trecho[];
    maiores: { nome: string; valor: Valor; participacao: number; etiqueta?: string }[];
  }[];
}

/** Lista de barras horizontais (a pagar por semana); a maior ocupa a largura toda. */
export interface CartaoBarrasHorizontais extends CartaoBase {
  tipo: 'barras-horizontais';
  escala: Escala;
  itens: { rotulo: string; sub?: string; valor: number; status?: Status }[];
  // mostra só os primeiros itens, na ordem da API, com o botão "Ver mais" para o resto
  limite?: number | null;
}

/** Um número grande com o texto que o explica, ao lado de um gráfico (faturamento por colaborador). */
export interface CartaoNumeroGrafico extends CartaoBase {
  tipo: 'numero-grafico';
  numero: {
    valor: Valor;
    texto: Trecho[];
    // "▲ 3% em 12 meses": a seta segue o sinal do valor; o tom diz se é bom ou ruim
    variacao?: { valor: Valor; texto: string; tom: Status };
    nota?: string;
  };
  grafico: Grafico;
}

/**
 * Lista em que cada linha abre o próprio gráfico ao lado (produtividade por setor). A primeira linha
 * começa escolhida. A última coluna é a tendência da linha (realizado cheio, comparação tracejada).
 */
export interface CartaoListaDetalhe extends CartaoBase {
  tipo: 'lista-detalhe';
  // `ordenavel` e `ordenar` como no cartão `tabela`; a última coluna (a tendência) não ordena
  colunas: {
    rotulo: string;
    alinhar?: 'esquerda' | 'direita' | 'centro';
    ocultarNoCelular?: boolean;
    ordenavel?: boolean | null;
  }[];
  ordenar?: boolean | null;
  itens: {
    id: string;
    // uma a menos que as colunas: a última é a tendência
    celulas: Celula[];
    tendencia: { realizado: number[]; comparacao: number[] };
    detalhe: { titulo: string; grafico: GraficoLinhas };
  }[];
}

/**
 * Ciclo de caixa em réguas de dias: compra → venda → recebe, compra → paga e o dinheiro preso.
 * Cada trecho vai de `de` a `ate` (em dias), já calculados; a régua vai até o maior `ate`.
 */
export interface CartaoCicloCaixa extends CartaoBase {
  tipo: 'ciclo-caixa';
  linhas: {
    rotulo: string;
    trechos: {
      // texto dentro do trecho ("Estoque 15 d")
      rotulo: string;
      de: number;
      ate: number;
      estilo: 'estoque' | 'recebimento' | 'pagamento' | 'preso';
    }[];
  }[];
  // frases do rodapé, lado a lado ("Eram 17 dias em março; hoje 22")
  rodape?: Trecho[][];
  // os prazos mês a mês, embaixo
  grafico?: GraficoLinhas;
}

/**
 * De onde vem a projeção de caixa: a barra do que já está lançado contra o que falta lançar e uma
 * linha por origem (títulos lançados e cada provisão), em entradas e saídas. Na visão "Só lançados",
 * o que não entra no saldo vem `riscado`.
 */
export interface CartaoOrigemProjecao extends CartaoBase {
  tipo: 'origem-projecao';
  // proporções somam 1; `lancado` grafite, `nao-lancado` bege
  // `dica`: o texto ao passar o mouse ou focar a parte ("Lançado · R$ 9,33 mi · 36,1% do movimento em 60 dias")
  barra: { rotulo: string; proporcao: number; estilo: 'lancado' | 'nao-lancado'; dica?: string | null }[];
  // embaixo da barra ("Ainda não lançado: −R$ 1,96 mi de efeito líquido…")
  texto?: Trecho[];
  grupos: {
    titulo: string;
    itens: {
      nome: string;
      // com sinal: saída negativa
      valor: Valor;
      // `lancado` cinza; `nao-lancado` e `futuro` (V2) em bege
      etiqueta: { rotulo: string; estilo: 'lancado' | 'nao-lancado' | 'futuro' };
      // fora do saldo da visão escolhida: linha apagada e número riscado
      riscado?: boolean | null;
    }[];
  }[];
}

/** Um grupo das provisões pelo histórico. Valores em reais. */
export interface LinhaProvisao {
  id: string;
  nome: string;
  // segunda linha, menor ("não recorrente: desligado")
  detalhe?: string | null;
  // desligado: a provisão não entra na projeção (linha apagada)
  ligado: boolean;
  // média por mês no período escolhido
  media: number;
  // lançado nos próximos 30 dias; null: nada lançado ("–")
  lancado: number | null;
  // média − lançado, nunca abaixo de zero
  sugerida: number;
  // o que a projeção usa nos próximos 30 dias: o valor digitado ou, sem ele, o sugerido
  usado: number;
  // texto de quem mudou o valor ("personalizado por Ana em 05/11"); null: usa o sugerido
  personalizado?: string | null;
}

/**
 * Provisões pelo histórico: completa o que ainda não foi lançado com a média do período. Quem vê o
 * painel muda o período, liga e desliga cada grupo e digita um valor; cada mudança vai para a API
 * (PUT), que grava para o cliente e recalcula a tela. O campo mostra e recebe o valor em milhares
 * de reais (sufixo "mil"); o PUT vai em reais.
 */
export interface CartaoProvisoes extends CartaoBase {
  tipo: 'provisoes';
  // chave do período da média (Último mês, 3, 6 e 12 meses)
  periodos: { id: string; rotulo: string }[];
  periodo: string;
  // cabeçalhos das colunas
  colunas: { usar: string; grupo: string; media: string; lancado: string; sugerida: string; usado: string };
  grupos: LinhaProvisao[];
  // false: só leitura (chaves, período e campos desligados)
  editavel: boolean;
}

// ---------- Matriz BCG (Estoque, EST-01) ----------

/** O id do quadrante é também o id da opção do filtro `classe`. A cor fica no front, pelo id. */
export type IdQuadranteBcg = 'estrela' | 'vaca-leiteira' | 'interrogacao' | 'abacaxi';

/**
 * Uma bolha: família (primeiro nível) ou produto (dentro da família aberta). Com o filtro Classe BCG,
 * o primeiro nível já são os produtos da classe (sem `produtos`, não abrem).
 */
export interface PontoBcg {
  // família: "familia-cortes-nobres"; produto: o código do ERP
  id: string;
  nome: string;
  quadrante: IdQuadranteBcg;
  // na unidade de `eixoX` (desde 15/12/2026, o volume vendido por mês)
  x: number;
  // na unidade de `eixoY` (desde 15/12/2026, a margem por unidade vendida, em reais)
  y: number;
  // faturamento de 12 meses, em reais (área da bolha)
  tamanho: number;
  // esmaecida. Desde o M3.2.0 os filtros tiram as bolhas de fora (a API manda false); fica para
  // compatibilidade
  apagado: boolean;
  // escreve o nome ao lado (os maiores do nível)
  rotular: boolean;
  dica: ItemValor[];
  // só nas famílias: os produtos dela, para abrir com o clique; null nos produtos e, desde 15/12/2026
  // (regra do Power BI da PJ), também nas famílias, que não abrem mais
  produtos: PontoBcg[] | null;
  // só nas famílias: a trilha ("Cortes nobres · 5 produtos") e o subtítulo com ela aberta
  trilha: string | null;
  subtituloAberto: string | null;
}

/** Dispersão de bolhas, uma por família: volume contra margem, com os cortes nas médias. */
export interface CartaoBcg extends CartaoBase {
  tipo: 'bcg';
  eixoX: Escala & { rotulo: string };
  eixoY: Escala & { rotulo: string };
  // { valor: 26189, rotulo: "média 26.189 por mês" }
  corteX: { valor: number; rotulo: string };
  corteY: { valor: number; rotulo: string };
  // na ordem: Estrela, Vaca leiteira, Interrogação, Abacaxi
  quadrantes: { id: IdQuadranteBcg; rotulo: string }[];
  // as famílias, da maior para a menor, só as dos filtros Seção e Classe BCG
  pontos: PontoBcg[];
  // "16 famílias vendidas em 12 meses", "4 famílias Abacaxi"
  trilha: string;
  // "Todas as famílias"
  rotuloVoltar: string;
}

/**
 * O que fazer em cada quadrante. Clicar num item troca o filtro `classe` para o `quadrante` dele;
 * clicar de novo (no item `selecionado`) volta ao padrão.
 */
export interface CartaoAcoesBcg extends CartaoBase {
  tipo: 'acoes-bcg';
  itens: {
    quadrante: IdQuadranteBcg;
    rotulo: string;
    // "3 abaixo do mínimo", "12% do estoque", "43% do faturamento"
    nota: string;
    acao: string;
    // produtos, faturado 12m e em estoque (este com status crítico no alerta)
    numeros: ItemValor[];
    // é o valor do filtro `classe` agora
    selecionado: boolean;
  }[];
}

// ---------- Carteira de clientes (COM-04) ----------

/**
 * Cor de um segmento da Matriz RFV, numa escala do status: os bons em azul (do mais forte ao contorno,
 * o dos novos), os que pedem atenção em âmbar, o crítico em vermelho e os que já saíram em cinza.
 */
export type EstiloSegmento =
  | 'saudavel-forte'
  | 'saudavel'
  | 'saudavel-claro'
  | 'saudavel-contorno'
  | 'atencao-claro'
  | 'atencao'
  | 'critico'
  | 'neutro-claro'
  | 'neutro';

/**
 * Matriz RFV 5×5 (frequência e valor nas linhas, recência nas colunas) e a lista dos segmentos com o
 * que fazer. Escolher um segmento (no quadro ou na lista) filtra as listas da tela ligadas a este
 * cartão (`segmento.cartao` da lista); escolher de novo tira o filtro. A escolha não vai para a API.
 */
export interface CartaoRfv extends CartaoBase {
  tipo: 'rfv';
  eixos: {
    // "Frequência e valor": a linha de cima é a maior
    linhas: string;
    // "Recência": a coluna da esquerda comprou há mais tempo
    colunas: string;
    // embaixo, nas pontas: "compraram há mais tempo", "compraram há pouco"
    inicio: string;
    fim: string;
  };
  // na ordem da API
  segmentos: {
    id: string;
    nome: string;
    estilo: EstiloSegmento;
    clientes: Valor;
    receita: Valor;
    // da receita de 12 meses
    participacao: Valor;
    acao: string;
  }[];
  // 5 linhas de 5 quadros: o id do segmento e quantos clientes caem ali
  grade: { segmento: string; clientes: Valor }[][];
  // "Limpar seleção"
  rotuloLimpar: string;
}

/** Coluna de um cartão `lista`. */
export interface ColunaLista {
  rotulo: string;
  alinhar?: 'esquerda' | 'direita' | 'centro' | null;
  ocultarNoCelular?: boolean;
  // false: a linha de baixo da célula (`sub`) some no celular
  subNoCelular?: boolean | null;
  // o cabeçalho ordena pelo `ordem` das células desta coluna (clicar de novo inverte)
  ordenavel?: boolean | null;
}

/** Um bloco de linhas rótulo e valor na abertura da lista ("A conta", "O pedido"). */
export interface BlocoAbertura {
  titulo: string;
  linhas: {
    rotulo: string;
    valor: Exibicao;
    // antes do rótulo ("×", "=", "−"): a conta escrita, sem o front calcular nada
    operador?: string | null;
    // a linha do resultado, em negrito e com o traço em cima
    forte?: boolean | null;
    // linha de baixo, menor ("68 t · custo +13,4%")
    sub?: string | null;
    // a cor do valor; com `sub`, a da linha de baixo
    tom?: Status | null;
  }[];
  // texto pequeno embaixo ("Produto novo: sem 3 meses de venda.")
  nota?: string | null;
  // aviso com o ícone de atenção ("Vence quando o caixa está mais apertado.")
  alerta?: string | null;
}

/**
 * O que abre embaixo de uma linha da lista: um gráfico com os números ao lado (o cliente sem comprar)
 * ou blocos de rótulo e valor lado a lado (a conta e o pedido da sugestão de compra), e os atalhos.
 */
export interface AberturaLista {
  titulo?: string | null;
  subtitulo?: string | null;
  legenda?: { nome: string; marca: MarcaLegenda }[] | null;
  grafico?: Grafico | null;
  // "Última compra", "Compra média por mês"; o status pinta o número
  numeros?: ItemValor[] | null;
  // embaixo dos números ("O que fazer: o gestor liga pessoalmente")
  acao?: Trecho[] | null;
  blocos?: BlocoAbertura[] | null;
  // "Ver no Estoque →", com a regra de `LinkTela`
  links?: LinkTela[] | null;
  // uma sublista no lugar do gráfico (as viagens da rota, os pedidos da viagem): as linhas abrem de
  // novo, uma por vez, até dois níveis; sem busca, filtro nem ordenação, na ordem da API
  colunas?: ColunaLista[] | null;
  linhas?: LinhaLista[] | null;
  // texto pequeno embaixo da sublista
  rodape?: string | null;
}

/** Um total com o texto que o explica ("R$ 611 mil em 71 produtos; …"). */
export interface ResumoLista {
  valor: Valor;
  texto: Trecho[];
}

export interface LinhaLista {
  id: string;
  celulas: Celula[];
  // o id de cada filtro da lista e do segmento da matriz ({ segmento: "camp", vendedor: "Ana" })
  chaves?: Record<string, string> | null;
  // o texto em que a busca procura ("Atacadão Nordeste Fortaleza")
  busca?: string | null;
  // null: a linha não abre
  abre?: AberturaLista | null;
}

/**
 * Lista com ordenação, busca, filtros e linha que abre na própria tabela (uma por vez). Sem
 * `paginada`, o front só filtra, procura e ordena as linhas que vieram; `total` e `segmento.totais`
 * dizem quantas existem ("Mostrando 24 de 2.180 clientes"). Com `paginada`, quem procura, filtra,
 * ordena e corta em páginas é a API (GET /api/telas/{tela}/cartoes/{id}/linhas).
 */
export interface CartaoLista extends CartaoBase {
  tipo: 'lista';
  colunas: ColunaLista[];
  // na ordem da API (a prioridade dela)
  linhas: LinhaLista[];
  // a ordem de início; null: a da API
  ordenacao?: { coluna: number; direcao: 'asc' | 'desc' } | null;
  // mostra só as primeiras, com o botão "Mostrar mais"
  limite?: number | null;
  // a lista vem em páginas: `linhas` é a primeira (na `ordenacao` de início e sem filtro), `total` é
  // quantas existem, e as outras páginas vêm de GET /api/telas/{tela}/cartoes/{id}/linhas
  paginada?: { porPagina: number } | null;
  busca?: { rotulo: string } | null;
  // listas suspensas, pelo `chaves` das linhas
  filtros?: { id: string; rotulo: string; todos: string; opcoes: { id: string; rotulo: string }[] }[] | null;
  // "clientes", "itens"
  rotuloTotal: string;
  // quantas linhas existem, sem filtro (quando vem só uma parte)
  total?: number | null;
  // a lista que a Matriz RFV filtra: a chave das linhas, o id do cartão `rfv` e quantas linhas existem
  // em cada segmento (sem filtro)
  segmento?: { chave: string; cartao: string; totais: Record<string, number> } | null;
  vazio?: string | null;
  // o total em cima da lista; com `secoes`, troca pelo da seção escolhida
  resumo?: ResumoLista | null;
  // aviso logo abaixo do total, antes da lista (o aperto de caixa da sugestão de compra)
  alerta?: { status: Status; texto: Trecho[] } | null;
  // botões de seção com o total de cada uma ("Todas R$ 611 mil", "Bovinos R$ 284 mil"), pelo `chaves`
  secoes?: {
    chave: string;
    rotuloTodas: string;
    opcoes: { id: string; rotulo: string; resumo: ResumoLista }[];
  } | null;
}

/**
 * Concentração (Pareto): os itens do maior para o menor, com a barra, a participação e o acumulado, a
 * linha de corte (onde o acumulado passa de 80%), a soma dos outros e a busca em todos.
 */
export interface CartaoPareto extends CartaoBase {
  tipo: 'pareto';
  escala: Escala;
  // "52% das compras com os 3 maiores; 10 fornecedores fazem 80%"
  destaque?: ResumoLista | null;
  // todos, do maior para o menor; sem busca, aparecem só os `limite` primeiros
  itens: {
    id: string;
    posicao: number;
    nome: string;
    // o que fornece, na dica do nome
    sub?: string | null;
    valor: number;
    participacao: Valor;
    acumulado: Valor;
  }[];
  limite: number;
  // a linha tracejada depois do item desta posição
  corte?: { posicao: number; rotulo: string } | null;
  // a soma dos que ficaram fora dos `limite` primeiros
  outros?: { rotulo: string; valor: number; participacao: Valor } | null;
  // "acumulado"
  rotuloAcumulado: string;
  busca?: { rotulo: string } | null;
  vazio?: string | null;
  link?: LinkTela | null;
}

// ---------- Logística (LOG-01) ----------

/**
 * Uma barra por item (rota) dividida em etapas (separação e estrada), na mesma escala para todas, com a
 * linha tracejada do prazo. As cores seguem a posição da etapa (categorias, não status).
 */
export interface CartaoEtapas extends CartaoBase {
  tipo: 'etapas';
  // { unidade: "dias", casas: 1 }
  escala: Escala;
  // da esquerda para a direita; o `detalhe` vai na legenda ("pedido → saída")
  etapas: { id: string; nome: string; detalhe?: string | null }[];
  // "prazo: 1 dia útil"
  limite?: { valor: number; rotulo: string } | null;
  // na ordem da API (o maior total primeiro); um valor por etapa
  itens: { rotulo: string; sub?: string | null; valores: number[]; total: Valor; status?: Status | null }[];
  // mostra só os primeiros itens, com o botão "Ver mais" (o `limite` daqui é o prazo)
  mostrarPrimeiros?: number | null;
}

/**
 * Ocupação dos veículos: uma barra por veículo num trilho de escala fixa (de 0 a `escala.max`), com as
 * marcas das faixas e a cor do status de cada um. A sobrecarga (acima da capacidade) fica hachurada.
 */
export interface CartaoOcupacao extends CartaoBase {
  tipo: 'ocupacao';
  // { unidade: "pct", max: 110 }
  escala: { unidade: Unidade; max: number };
  // em ordem; o `ate` de cada uma (menos a última) vira uma marca no trilho; elas fazem a legenda, e a
  // última é a sobrecarga
  faixas: { ate: number; status: Status; rotulo: string }[];
  // na ordem da API (a maior ocupação primeiro)
  itens: {
    id: string;
    rotulo: string;
    // "RIX-2B41 · 1,6 t"
    sub?: string | null;
    valor: Valor;
    // "46 viagens"
    detalhe?: string | null;
    status?: Status | null;
    sobrecarga?: boolean | null;
  }[];
  // mostra só os primeiros itens, na ordem da API, com o botão "Ver mais" para o resto
  limite?: number | null;
}

export type Cartao =
  | CartaoEtapas
  | CartaoOcupacao
  | CartaoRfv
  | CartaoLista
  | CartaoPareto
  | CartaoAndamentoMes
  | CartaoFatores
  | CartaoContraMeta
  | CartaoTabela
  | CartaoDestaques
  | CartaoGraficos
  | CartaoFaixas
  | CartaoMatriz
  | CartaoDre
  | CartaoArvoreMensal
  | CartaoBarraPartes
  | CartaoDesvios
  | CartaoJanelas
  | CartaoDoisLados
  | CartaoBarrasHorizontais
  | CartaoNumeroGrafico
  | CartaoListaDetalhe
  | CartaoCicloCaixa
  | CartaoOrigemProjecao
  | CartaoProvisoes
  | CartaoBcg
  | CartaoAcoesBcg
  | CartaoRealIdeal
  | CartaoSaudeEstoque
  // padrão visual M3.8: os cartões vd- (vendas.ts) e rp- (receberPagar.ts)
  | CartaoVendas
  | CartaoReceberPagar
  // Clientes e atendimentos (clientes.ts)
  | CartaoClientes
  // Equipe comercial (equipe.ts)
  | CartaoEquipe
  // Pessoas (pessoas.ts)
  | CartaoPessoas
  // Fluxo de caixa (fluxoCaixa.ts)
  | CartaoFluxoCaixa;

/**
 * O pedido de uma página de lista `paginada` (GET /api/telas/{tela}/cartoes/{cartao}/linhas). `ordem` é
 * o índice de uma coluna `ordenavel`; `filtros`, pelo `id` de `filtros` da lista e o `id` da opção
 * (vão como `filtro=id:valor`, um por filtro escolhido).
 */
export interface PedidoPaginaLista {
  pagina: number;
  busca?: string;
  ordem?: number;
  direcao?: 'asc' | 'desc';
  filtros?: Record<string, string>;
}

/**
 * Resposta de GET /api/telas/{tela}/cartoes/{cartao}/linhas. `total`: quantas linhas passam pela busca
 * e pelos filtros. Página além do fim: `linhas` vazia, com o `total`.
 */
export interface PaginaLista {
  linhas: LinhaLista[];
  total: number;
  pagina: number;
  porPagina: number;
}

/** Corpo de PUT /api/telas/{tela}/cartoes/{cartao}/periodo (cartão de provisões). */
export interface MudancaPeriodoProvisoes {
  periodo: string;
}

/**
 * Corpo de PUT /api/telas/{tela}/cartoes/{cartao}/grupos/{grupo} (cartão de provisões). `valor` em
 * reais; null volta ao sugerido.
 */
export interface MudancaGrupoProvisao {
  ligado: boolean;
  valor: number | null;
}

export interface PainelPayload {
  tela: TelaPainel;
  versaoContrato: '1.0';
  cliente: { nome: string; sigla: string; logoUrl: string | null };
  // ISO 8601. null até a primeira carga do cliente terminar (nesse caso não vem cartão)
  dadosAte: string | null;
  atualizadoEm: string | null;
  // texto de frescor pronto, nas telas que são o retrato do dia ("Estoque de hoje, 12/10, atualizado
  // às 9h"); quando vem, fica no lugar do que o front monta com `dadosAte` e `atualizadoEm`
  frescor?: string | null;
  filtros: FiltroPainel[];
  // painel que só vale em alguns setores (o Estoque, na Distribuidora); null ou ausente = todos
  escopo?: EscopoSetor | null;
  aviso?: Aviso;
  // números grandes do topo (até 3); com `padrao: 'vgx'`, os cartões pequenos do padrão M3.8 (até 4 por linha)
  destaques: ItemDestaque[];
  // linha de KPIs (no lugar dos destaques, em Clientes)
  kpis: Kpi[];
  // com `padrao: 'vgx'`, a linha de números do padrão M3.8
  apoios: ItemDestaque[];
  cartoes: Cartao[];
}
