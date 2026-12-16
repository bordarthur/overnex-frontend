import type {
  Cartao,
  CartaoBcg,
  CartaoLista,
  CartaoProvisoes,
  IdQuadranteBcg,
  MudancaGrupoProvisao,
  PaginaLista,
  PainelPayload,
  PedidoPaginaLista,
  PontoBcg,
  TabelaNomes,
  TelaPainel,
} from '../contracts/painel';
import type { PersonaFake } from '../auth/personasFake';
import type { SessaoPayload } from '../contracts/sessao';
import { CODIGO_DA_TELA, type TelaApp } from '../contracts/telas';
import type { Indicador, Secao, VisaoGeralPayload } from '../contracts/visaoGeral';
import { ordenarPor } from '../screens/paineis/ordenarTabela';
import { TELAS_PAINEL } from '../screens/paineis/telas';
import { semAcento } from '../format';
import { ApiErro, type ApiClient } from './client';
import {
  MSG,
  clienteDoBanco,
  criarBancoGestao,
  apagarUsuario,
  criarEmpresa,
  gestaoDoBanco,
  mudarEmpresa,
  mudarUnidade,
  pedirConvite,
  repedirConvite,
  gravarPreferenciaDoCliente,
  mudarAcessoDoPerfil,
  mudarNomesDoPerfil,
  mudarAcessoDaPessoa,
  mudarNomesDaPessoa,
  mudarAcessoDoUsuario,
  mudarPainel,
  mudarPreferencia,
  mudarSessaoDoUsuario,
  mudarUsuario,
  preferenciaDoCliente,
  salvarFeriado,
  sessaoDoBanco,
  soAdmin,
  tirarFeriado,
  usuarioDaPersona,
  usuariosDoBanco,
  valoresNegociosDo,
} from './mockGestao';
import fixtureCarteira from './fixtures/carteira.json';
import fixtureCarteiraAtivos from './fixtures/carteira-retencao-ativos.json';
import fixtureClientes from './fixtures/clientes.json';
import fixtureCompraPreco from './fixtures/compra-preco.json';
import fixtureCompraPrecoRecortes from './fixtures/compra-preco-recortes.json';
import fixtureCompras from './fixtures/compras.json';
import fixtureComprasSugestao from './fixtures/compras-sugestao.json';
import fixtureEquipe from './fixtures/equipe-comercial.json';
import fixtureEstoque from './fixtures/estoque.json';
import fixtureEstoqueExcesso from './fixtures/estoque-lista-excesso.json';
import fixtureEstoqueParados from './fixtures/estoque-lista-parados.json';
import fixtureFluxoCaixa from './fixtures/fluxo-caixa.json';
import fixtureLogistica from './fixtures/logistica.json';
import fixtureLogisticaMotoristas from './fixtures/logistica-devolucao-motoristas.json';
import fixtureFluxoCaixaProvisoes from './fixtures/fluxo-caixa-provisoes.json';
import fixturePessoas from './fixtures/pessoas.json';
import fixturePessoasNomes from './fixtures/pessoas-cargos-salarios-nomes.json';
import fixtureReceberPagar from './fixtures/receber-pagar.json';
import fixtureResultado from './fixtures/resultado.json';
import fixtureVendas from './fixtures/vendas.json';
import fixtureVendasAcimaMeta from './fixtures/vendas-acima-meta.json';
import fixtureLinhasCusto from './fixtures/visao-geral-linhas-custo.json';
import fixture from './fixtures/visao-geral.json';

// O JSON é o contrato 1.0 transcrito do mockup; o cast passa por unknown porque o TS infere
// os literais do JSON como string/number[] em vez das uniões e tuplas do contrato.
export const fixtureVisaoGeral = fixture as unknown as VisaoGeralPayload;

/**
 * Painéis com os números dos mockups Total M2.0.1 (comerciais e financeiros) e M2.1.1 (Pessoas e o
 * realizado do Caixa, no Fluxo de caixa).
 */
export const fixturesPainel: Record<TelaPainel, PainelPayload> = {
  vendas: fixtureVendas as unknown as PainelPayload,
  'equipe-comercial': fixtureEquipe as unknown as PainelPayload,
  clientes: fixtureClientes as unknown as PainelPayload,
  // mockup M3.2.0 (01-carteira), convertido para o contrato
  carteira: fixtureCarteira as unknown as PainelPayload,
  resultado: fixtureResultado as unknown as PainelPayload,
  'receber-pagar': fixtureReceberPagar as unknown as PainelPayload,
  'fluxo-caixa': fixtureFluxoCaixa as unknown as PainelPayload,
  pessoas: fixturePessoas as unknown as PainelPayload,
  // o demo do back (overnex-backend/api/app/telas/paineis/demo/estoque.json), com a regra provisória
  estoque: fixtureEstoque as unknown as PainelPayload,
  // mockup M3.2.0 (03-compras), convertido para o contrato
  compras: fixtureCompras as unknown as PainelPayload,
  // mockup M3.2.0 (04-compra-preco), convertido para o contrato
  'compra-preco': fixtureCompraPreco as unknown as PainelPayload,
  // mockup M3.2.0 (05-logistica), convertido para o contrato
  logistica: fixtureLogistica as unknown as PainelPayload,
};

/**
 * Filtros do Estoque, como a API (regra do Power BI da PJ, 15/12/2026): as opções precisam existir
 * (senão, 422), a Classe BCG marca o item do "O que fazer", e a matriz fica só com as famílias que passam
 * nos filtros (da Seção e, com a Classe BCG, as dela). Os outros números o mock não recalcula.
 */
function aplicarFiltrosEstoque(painel: PainelPayload, filtros: Record<string, string>): PainelPayload {
  for (const f of painel.filtros) {
    const valor = filtros[f.id];
    if (valor !== undefined && !f.opcoes.some((o) => o.id === valor))
      throw new ApiErro(422, 'Filtro inválido.');
  }
  const rotuloDe = (filtro: string, id: string | undefined) =>
    painel.filtros.find((f) => f.id === filtro)?.opcoes.find((o) => o.id === id)?.rotulo;
  const classe = filtros.classe as IdQuadranteBcg | undefined;
  const secao = rotuloDe('secao', filtros.secao);
  if (!classe && !secao) return painel;

  const daSecao = (p: PontoBcg) => !secao || p.dica.find((d) => d.rotulo === 'Seção')?.valor === secao;
  const familias = (n: number) => (n === 1 ? '1 família' : `${n} famílias`);
  const matriz = (c: CartaoBcg): CartaoBcg => {
    const daSecaoSo = c.pontos.filter(daSecao);
    if (!classe)
      return { ...c, pontos: daSecaoSo, trilha: `${familias(daSecaoSo.length)} vendidas em 12 meses` };
    const nome = rotuloDe('classe', classe);
    const pontos = daSecaoSo
      .filter((p) => p.quadrante === classe)
      .sort((a, b) => b.tamanho - a.tamanho)
      .map((p, i) => ({ ...p, rotular: i < 8 }));
    return {
      ...c,
      subtitulo: `Só as famílias ${nome}, 12 meses. Toque no quadrante para voltar.`,
      pontos,
      trilha: `${familias(pontos.length)} ${nome}`,
    };
  };
  return {
    ...painel,
    cartoes: painel.cartoes.map((c) =>
      c.tipo === 'bcg'
        ? matriz(c)
        : c.tipo === 'acoes-bcg'
          ? { ...c, itens: c.itens.map((i) => ({ ...i, selecionado: i.quadrante === classe })) }
          : // com a Seção, o real contra ideal já começa nela
            c.tipo === 'real-ideal' && filtros.secao
            ? { ...c, aberto: [filtros.secao] }
            : c,
    ),
  };
}

/**
 * Cartões que mudam com um filtro, por `tela?filtro=opção`: no mock, os outros filtros não mudam os
 * números, mas a chave "Só lançados / Lançados + provisões" troca a projeção do Fluxo de caixa, e a
 * "Tudo / Excesso / Parados" troca a lista do Estoque, a "Safra / Ativos", a retenção da Carteira, e o
 * "Simular faturamento" +10%, a sugestão de compras, e o seletor do Compra × preço, o preço e custo.
 */
export const variantesPainel: Record<string, Cartao[]> = {
  'logistica?devolucao=motoristas': fixtureLogisticaMotoristas as unknown as Cartao[],
  'carteira?retencao=ativos': fixtureCarteiraAtivos as unknown as Cartao[],
  'fluxo-caixa?projecao=provisoes': fixtureFluxoCaixaProvisoes as unknown as Cartao[],
  'estoque?lista=excesso': fixtureEstoqueExcesso as unknown as Cartao[],
  'estoque?lista=parados': fixtureEstoqueParados as unknown as Cartao[],
  // das 12 combinações de Horizonte e Simular faturamento, o mock só tem a +10% em 15 dias
  'compras?simular=mais10': [fixtureComprasSugestao['15-mais10'] as unknown as Cartao],
  // o seletor de seção ou item troca o preço e custo
  ...Object.fromEntries(
    Object.entries(fixtureCompraPrecoRecortes).map(([id, c]) => [
      `compra-preco?recorte=${id}`,
      [c as unknown as Cartao],
    ]),
  ),
};

function aplicarVariantes(painel: PainelPayload, tela: TelaPainel, filtros: Record<string, string>) {
  const trocas = Object.entries(filtros).flatMap(
    ([id, valor]) => variantesPainel[`${tela}?${id}=${valor}`] ?? [],
  );
  if (trocas.length === 0) return painel;
  const porId = new Map(trocas.map((c) => [c.id, c]));
  return { ...painel, cartoes: painel.cartoes.map((c) => porId.get(c.id) ?? c) };
}

/**
 * Uma página de lista `paginada`, como a API: confere a coluna e os filtros (com os mesmos textos de
 * erro), procura sem caixa e sem acento, filtra pelas `chaves`, ordena pelo `ordem` das células e corta.
 * O mock só tem as linhas que vieram no cartão (a primeira página do demo do back, 50 de 2.180).
 */
export function paginaDaLista(lista: CartaoLista, pedido: PedidoPaginaLista): PaginaLista {
  const porPagina = lista.paginada?.porPagina;
  if (!porPagina) throw new ApiErro(404, 'Esta lista não tem páginas.');
  const { pagina, busca, filtros = {} } = pedido;
  const ordem = pedido.ordem ?? lista.ordenacao?.coluna;
  const direcao = pedido.direcao ?? lista.ordenacao?.direcao ?? 'asc';
  if (ordem != null && lista.colunas[ordem]?.ordenavel !== true) throw new ApiErro(422, 'Coluna sem ordem.');
  for (const [id, valor] of Object.entries(filtros)) {
    const filtro = (lista.filtros ?? []).find((f) => f.id === id);
    if (!filtro) throw new ApiErro(422, `Filtro desconhecido: ${id}.`);
    if (!filtro.opcoes.some((o) => o.id === valor)) throw new ApiErro(422, 'Filtro inválido.');
  }
  const q = semAcento((busca ?? '').trim());
  const passam = lista.linhas.filter(
    (l) =>
      Object.entries(filtros).every(([id, valor]) => l.chaves?.[id] === valor) &&
      (!q || semAcento(l.busca ?? '').includes(q)),
  );
  const ordenadas = ordem == null ? passam : ordenarPor(passam, (l) => l.celulas[ordem], direcao === 'asc');
  return {
    linhas: ordenadas.slice((pagina - 1) * porPagina, pagina * porPagina),
    total: passam.length,
    pagina,
    porPagina,
  };
}

/** Provisões gravadas no mock (PUT), como o back as guardaria para o cliente. */
interface EstadoProvisoes {
  periodo?: string;
  grupos: Map<string, MudancaGrupoProvisao>;
}

/**
 * Cartão de provisões com as escolhas gravadas. Como no seletor da Visão geral, o mock só muda o
 * cartão (período, chave, valor usado e quem personalizou); os outros números não são recalculados.
 */
function aplicarProvisoes(cartao: CartaoProvisoes, estado: EstadoProvisoes, papel: string): CartaoProvisoes {
  return {
    ...cartao,
    periodo: estado.periodo ?? cartao.periodo,
    editavel: cartao.editavel && papel !== 'leitor',
    grupos: cartao.grupos.map((g) => {
      const m = estado.grupos.get(g.id);
      if (!m) return g;
      return {
        ...g,
        ligado: m.ligado,
        usado: m.valor ?? g.sugerida,
        personalizado: m.valor == null ? null : 'personalizado por você agora',
      };
    }),
  };
}

/** "Mostrar nomes": a tabela de uma linha por pessoa, por tela e cartão. Pessoas fictícias. */
export const fixturesNomes: Record<string, TabelaNomes> = {
  'pessoas/cargos-salarios': fixturePessoasNomes as unknown as TabelaNomes,
};

// Linhas de custo além das que o Automático mostra, para o seletor "Linhas de custo" no mock.
const linhasExtras = fixtureLinhasCusto.linhas as unknown as Indicador[];

/**
 * Seção com seletor, como o back a montaria para a escolha gravada: na fixture, os velocímetros
 * são as linhas do Automático e, por último, o "Outros". Com outro número de linhas, o mock corta
 * a lista (completada com as linhas extras) e só renomeia o "Outros": os números dele não mudam.
 */
function aplicarEscolha(secao: Secao, escolha: string | undefined): Secao {
  const seletor = secao.seletor;
  if (!seletor || !escolha || escolha === seletor.valor) return secao;
  const outros = secao.indicadores.at(-1);
  if (!outros) return secao;
  const linhas = [...secao.indicadores.slice(0, -1), ...linhasExtras];
  const n = escolha === 'auto' ? secao.indicadores.length - 1 : Number(escolha);
  // na fixture, além das 7 linhas há outras 9 pequenas, que vão sempre no "Outros"
  const resto = linhas.length - n + 9;
  const indicadores = [...linhas.slice(0, n), { ...outros, nome: `Outros (${resto} linhas)` }];
  // o botão "Ver também" diz o que está escondido, como o back mandaria
  const escondidos = secao.mostrarPrimeiros ? indicadores.slice(secao.mostrarPrimeiros) : [];
  return {
    ...secao,
    seletor: { ...seletor, valor: escolha },
    indicadores,
    rotuloMais: escondidos.length
      ? `Ver também ${escondidos
          .map((i) => i.nome.replace(/^CMV de /, ''))
          .join(', ')
          .replace(/, ([^,]*)$/, ' e $1')}`
      : null,
  };
}

/** Slug da empresa das fixtures das telas ("Cliente Demo"). */
export const SLUG_DEMO = 'demo';

/**
 * Cenários da Visão geral no mock, para ver os estados da tela (VITE_MOCK_CENARIO em dev):
 * - completo: a fixture completa (padrão)
 * - vazio: sem seções e sem data de carga ("Ainda não há dados para este período.")
 * - erro: falha de servidor
 * - sem-permissao: 403, como a API real responderia
 * - acima-meta: como o completo, mas Vendas com a venda acima da meta (o cenário do mockup M3.6.4)
 */
export type CenarioMock = 'completo' | 'vazio' | 'erro' | 'sem-permissao' | 'acima-meta';

/** Vendas com a venda acima da meta (VITE_MOCK_CENARIO=acima-meta). */
export const fixtureVendasAcima = fixtureVendasAcimaMeta as unknown as PainelPayload;

/**
 * Cliente de desenvolvimento. Os filtros (mês e CNPJ) não mudam os números: a fixture é uma só, e
 * nas outras empresas do mock só o nome do cabeçalho muda.
 *
 * Quem está logado vem de `persona` (padrão: o usuário de desenvolvimento, com uma empresa só); a
 * sessão, as telas liberadas e a Gestão saem do banco do mock (mockGestao.ts). Com `sessao`, a
 * sessão é essa, fixa, seja qual for a empresa pedida (para testes).
 */
export function criarMockClient({
  atrasoMs = 300,
  payload = fixtureVisaoGeral,
  sessao: sessaoFixa,
  paineis = fixturesPainel,
  cenario = 'completo',
  persona = 'cliente',
}: {
  atrasoMs?: number;
  payload?: VisaoGeralPayload;
  sessao?: SessaoPayload;
  paineis?: Record<TelaPainel, PainelPayload>;
  cenario?: CenarioMock;
  persona?: PersonaFake | (() => Promise<PersonaFake>);
} = {}): ApiClient {
  const banco = criarBancoGestao();
  // os cenários de falha (VITE_MOCK_CENARIO): 'erro' em toda rota; 'sem-permissao', com o texto da rota
  const falharPeloCenario = (semPermissao?: string) => {
    if (cenario === 'erro') throw new ApiErro(500, 'Falha simulada do servidor.');
    if (semPermissao && cenario === 'sem-permissao') throw new ApiErro(403, semPermissao);
  };
  const quem = async () => usuarioDaPersona(typeof persona === 'function' ? await persona() : persona);
  // como GET /api/sessao: 403 para a empresa que a pessoa não pode abrir
  const sessaoDe = async (cliente?: string) =>
    sessaoFixa ?? sessaoDoBanco(banco, await quem(), cliente || undefined);
  // como as rotas de tela: a empresa precisa ser da pessoa, e a tela, estar ligada e liberada a ela
  // e cada unidade de `?unidades=` precisa ser dela (como a API: unidade de fora, 403)
  const abrirTela = async (cliente: string, tela: TelaApp, unidades?: string) => {
    const s = await sessaoDe(cliente);
    if (!s.cliente || !s.telas.includes(CODIGO_DA_TELA[tela])) throw new ApiErro(403, MSG.negado);
    const delas = new Set(s.empresas.map((e) => e.id));
    if (unidades?.split(',').some((u) => !delas.has(u))) throw new ApiErro(403, MSG.negado);
    return { ...s, cliente: s.cliente };
  };
  // as fixtures são da empresa demo; nas outras, o cabeçalho mostra a empresa aberta
  const daEmpresa = <T extends { cliente: VisaoGeralPayload['cliente'] }>(
    dados: T,
    { nome, sigla, logoUrl, slug }: NonNullable<SessaoPayload['cliente']>,
  ): T => (slug === SLUG_DEMO ? dados : { ...dados, cliente: { nome, sigla, logoUrl } });
  // provisões gravadas (PUT), por `empresa/tela/cartão`
  const provisoes = new Map<string, EstadoProvisoes>();
  const estadoProvisoes = (cliente: string, tela: TelaPainel, cartao: string) => {
    const chave = `${cliente}/${tela}/${cartao}`;
    let estado = provisoes.get(chave);
    if (!estado) provisoes.set(chave, (estado = { grupos: new Map() }));
    return estado;
  };
  // o cartão de provisões da tela, para validar o que chega no PUT como a API faria
  const cartaoProvisoes = async (cliente: string, tela: TelaPainel, cartao: string) => {
    const c = paineis[tela].cartoes.find((x) => x.id === cartao);
    if (c?.tipo !== 'provisoes') throw new ApiErro(404, 'Este cartão não tem provisões.');
    falharPeloCenario();
    if (cenario === 'sem-permissao' || (await sessaoDe(cliente)).papel === 'leitor')
      throw new ApiErro(403, 'Você não pode mudar as provisões deste painel.');
    return c;
  };
  const esperar = (signal?: AbortSignal) =>
    new Promise<void>((resolve, reject) => {
      if (atrasoMs <= 0) return resolve();
      const t = setTimeout(resolve, atrasoMs);
      signal?.addEventListener('abort', () => {
        clearTimeout(t);
        reject(signal.reason);
      });
    });
  // quem está na Gestão; quem pode abrir cada rota, o banco decide (gestaoDoBanco, clienteDoBanco)
  const naGestao = async (signal?: AbortSignal) => {
    await esperar(signal);
    falharPeloCenario();
    return quem();
  };
  // usuários e gravações são só do Admin BORD; devolve quem está gravando, para as regras que olham o autor
  const admin = async (signal?: AbortSignal) => {
    const id = await naGestao(signal);
    soAdmin(banco, id);
    return id;
  };

  return {
    dadosFicticios: true,
    async obterSessao(cliente, opcoes) {
      await esperar(opcoes?.signal);
      return sessaoDe(cliente);
    },
    async obterVisaoGeral(cliente, filtros, opcoes) {
      await esperar(opcoes?.signal);
      falharPeloCenario(MSG.negado);
      const { cliente: empresa } = await abrirTela(cliente, 'visao-geral', filtros?.unidades);
      const dados = daEmpresa(payload, empresa);
      // Como a API responde antes da primeira carga do cliente.
      if (cenario === 'vazio') return { ...dados, dadosAte: null, atualizadoEm: null, secoes: [] };
      return {
        ...dados,
        secoes: dados.secoes.map((s) =>
          aplicarEscolha(s, s.seletor ? preferenciaDoCliente(banco, empresa.slug, s.seletor.id) : undefined),
        ),
      };
    },
    async salvarPreferenciaVisaoGeral(cliente, id, valor) {
      await esperar();
      falharPeloCenario();
      const s = await sessaoDe(cliente);
      if (s.papel === 'leitor') throw new ApiErro(403, 'Você não pode mudar esta escolha.');
      gravarPreferenciaDoCliente(banco, s.cliente?.slug ?? cliente, id, valor);
    },
    async obterValoresNegocios(cliente, filtros, opcoes) {
      await esperar(opcoes?.signal);
      falharPeloCenario();
      const s = await sessaoDe(cliente);
      if (!s.cliente) throw new ApiErro(403, MSG.negado);
      return valoresNegociosDo(banco, s.cliente.slug, filtros?.mes);
    },
    // Os filtros (mês, empresa, canal...) não mudam os números: cada tela tem uma fixture só. A
    // exceção são as variantes (a projeção com provisões) e as provisões gravadas.
    async obterPainel(cliente, tela, filtros = {}, opcoes) {
      await esperar(opcoes?.signal);
      falharPeloCenario(MSG.negado);
      const s = await abrirTela(cliente, tela, filtros.unidades);
      const painel = daEmpresa(
        cenario === 'acima-meta' && tela === 'vendas' ? fixtureVendasAcima : paineis[tela],
        s.cliente,
      );
      // painel de um setor sem nenhuma unidade pedida dele: como a API, só o escopo e o aviso
      const doSetor = painel.escopo
        ? new Set(
            (s.negocios?.setores ?? [])
              .filter((x) => painel.escopo!.setores.includes(x.id))
              .flatMap((x) => x.grupos.flatMap((g) => g.unidades)),
          )
        : null;
      if (
        doSetor &&
        s.negocios &&
        filtros.unidades &&
        !filtros.unidades.split(',').some((u) => doSetor.has(u))
      )
        return {
          ...painel,
          filtros: [],
          kpis: [],
          destaques: [],
          apoios: [],
          cartoes: [],
          aviso: {
            tom: 'info',
            texto: [
              {
                texto: `${TELAS_PAINEL[tela].titulo} é um painel da Distribuidora. Volta quando ela estiver marcada em Negócios.`,
              },
            ],
          },
        };
      if (cenario === 'vazio')
        return {
          ...painel,
          dadosAte: null,
          atualizadoEm: null,
          destaques: [],
          kpis: [],
          apoios: [],
          cartoes: [],
        };
      const comVariantes = aplicarVariantes(
        tela === 'estoque' ? aplicarFiltrosEstoque(painel, filtros) : painel,
        tela,
        filtros,
      );
      return {
        ...comVariantes,
        cartoes: comVariantes.cartoes.map((c) =>
          c.tipo === 'provisoes'
            ? aplicarProvisoes(c, estadoProvisoes(cliente, tela, c.id), s.papel ?? '')
            : c,
        ),
      };
    },
    async salvarPeriodoProvisoes(cliente, tela, cartao, { periodo }) {
      await esperar();
      const c = await cartaoProvisoes(cliente, tela, cartao);
      if (!c.periodos.some((p) => p.id === periodo)) throw new ApiErro(422, 'Período inválido.');
      estadoProvisoes(cliente, tela, cartao).periodo = periodo;
    },
    async salvarGrupoProvisao(cliente, tela, cartao, grupo, mudanca) {
      await esperar();
      const c = await cartaoProvisoes(cliente, tela, cartao);
      if (!c.grupos.some((g) => g.id === grupo)) throw new ApiErro(404, 'Grupo de provisão não encontrado.');
      if (mudanca.valor != null && !(mudanca.valor >= 0))
        throw new ApiErro(422, 'O valor precisa ser zero ou mais.');
      estadoProvisoes(cliente, tela, cartao).grupos.set(grupo, mudanca);
    },
    async obterLinhas(cliente, tela, cartao, pedido, filtros = {}, opcoes) {
      await esperar(opcoes?.signal);
      falharPeloCenario(MSG.negado);
      await abrirTela(cliente, tela, filtros.unidades);
      const lista = paineis[tela].cartoes.find((c) => c.id === cartao);
      if (lista?.tipo !== 'lista' || !lista.paginada) throw new ApiErro(404, 'Esta lista não tem páginas.');
      // sem carga: como a API, a lista vazia, sem conferir a busca, a ordem e os filtros
      if (cenario === 'vazio')
        return { linhas: [], total: 0, pagina: pedido.pagina, porPagina: lista.paginada.porPagina };
      return paginaDaLista(lista, pedido);
    },
    async obterNomes(cliente, tela, cartao, _filtros, opcoes) {
      await esperar(opcoes?.signal);
      falharPeloCenario('Você não pode ver os nomes deste cartão.');
      await abrirTela(cliente, tela);
      const tabela = fixturesNomes[`${tela}/${cartao}`];
      if (!tabela) throw new ApiErro(404, 'Este cartão não tem nomes.');
      return tabela;
    },
    gestao: {
      async obterGestao(opcoes) {
        return gestaoDoBanco(banco, await naGestao(opcoes?.signal));
      },
      async obterCliente(slug, opcoes) {
        return clienteDoBanco(banco, await naGestao(opcoes?.signal), slug);
      },
      async obterUsuarios(opcoes) {
        await admin(opcoes?.signal);
        return usuariosDoBanco(banco);
      },
      async salvarPainel(slug, codigo, ligado) {
        await admin();
        mudarPainel(banco, slug, codigo, ligado);
      },
      async salvarAcessoDoPerfil(slug, perfil, codigo, ve) {
        await admin();
        mudarAcessoDoPerfil(banco, slug, perfil, codigo, ve);
      },
      async salvarNomesDoPerfil(slug, perfil, codigo, veNomes) {
        await admin();
        mudarNomesDoPerfil(banco, slug, perfil, codigo, veNomes);
      },
      async salvarAcessoDaPessoa(slug, pessoa, codigo, ve) {
        await admin();
        mudarAcessoDaPessoa(banco, slug, pessoa, codigo, ve);
      },
      async salvarNomesDaPessoa(slug, pessoa, codigo, veNomes) {
        await admin();
        mudarNomesDaPessoa(banco, slug, pessoa, codigo, veNomes);
      },
      async salvarPreferencia(slug, id, valor) {
        await admin();
        mudarPreferencia(banco, slug, id, valor);
      },
      async salvarFeriado(slug, data, nome) {
        await admin();
        salvarFeriado(banco, slug, data, nome);
      },
      async tirarFeriado(slug, data) {
        await admin();
        tirarFeriado(banco, slug, data);
      },
      async salvarUsuario(id, mudanca) {
        mudarUsuario(banco, await admin(), id, mudanca);
      },
      async salvarSessaoDoUsuario(id, minutos) {
        await admin();
        mudarSessaoDoUsuario(banco, id, minutos);
      },
      async salvarAcessoDoUsuario(id, ativo) {
        mudarAcessoDoUsuario(banco, await admin(), id, ativo);
      },
      async apagarUsuario(id) {
        apagarUsuario(banco, await admin(), id);
      },
      async criarCliente(nova) {
        await admin();
        return criarEmpresa(banco, nova);
      },
      async salvarCliente(slug, mudanca) {
        await admin();
        mudarEmpresa(banco, slug, mudanca);
      },
      async salvarUnidade(slug, id, mudanca) {
        await admin();
        mudarUnidade(banco, slug, id, mudanca);
      },
      async convidarUsuario(novo) {
        await admin();
        return pedirConvite(banco, novo);
      },
      async reenviarConvite(id) {
        await admin();
        return repedirConvite(banco, id);
      },
    },
  };
}
