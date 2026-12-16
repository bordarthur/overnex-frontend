import { useCallback, useMemo, useState } from 'react';
import { useTituloDaAba } from '../../app/tituloDaAba';
import { useClienteSlug } from '../../api/useClienteSlug';
import { usePainel } from '../../api/usePainel';
import { useSessao } from '../../api/useSessao';
import { useNegocios } from '../../app/negocios';
import { useAuth } from '../../auth/auth';
import { Assinatura } from '../../components/Assinatura';
import { Aviso } from '../../components/Aviso';
import { AvisoCarregando } from '../../components/AvisoCarregando';
import { BarraFiltros } from '../../components/BarraFiltros';
import { Cabecalho } from '../../components/Cabecalho';
import { Apoios, Destaques } from '../../components/Destaques';
import { EstadoDaFalha, EstadoTela } from '../../components/EstadoTela';
import { LinhaKpis } from '../../components/Kpi';
import { temPadraoVgx } from '../../components/padrao/itens';
import { TelaCompacta } from '../../components/padrao/TelaCompacta';
import type { FiltroPainel, TelaPainel } from '../../contracts/painel';
import { formatarAtualizacao } from '../../format';
import { montarFiltros } from '../visao-geral/filtros';
import { CartoesDaTela } from './CartoesDaTela';
import {
  ChavesCartaoContext,
  ConsultaPainelContext,
  MudarFiltroContext,
  SegmentosContext,
  type SegmentoEscolhido,
} from './consultaPainel';
import { juntarFiltros } from './filtrosPainel';
import { TELAS_PAINEL } from './telas';
import './PainelTela.css';

const SEM_FILTROS: FiltroPainel[] = [];

/**
 * Tela de painel por cartões (Vendas, Equipe comercial, Clientes, Carteira, Resultado, Receber e pagar, Fluxo de caixa, Pessoas, Estoque). Desenha só o que veio no
 * payload, na ordem em que veio. Use com `key={tela}` para os filtros não passarem de uma tela a outra.
 */
export function PainelTela({ tela }: { tela: TelaPainel }) {
  const { titulo, pergunta, comparar, semComparar, semPeriodo, avisoNoFim } = TELAS_PAINEL[tela];
  const { sair } = useAuth();
  const cliente = useClienteSlug();
  const sessao = useSessao();
  const negocios = useNegocios();
  // Só os chips que o usuário trocou; os outros ficam no padrão.
  const [valores, setValores] = useState<Record<string, string>>({});
  // Os filtros próprios da tela chegam com o payload; antes dele, ficam só os da sessão. Na troca
  // de filtro o payload anterior continua (placeholder), então os chips não somem.
  const [filtrosDaTela, setFiltrosDaTela] = useState<FiltroPainel[]>(SEM_FILTROS);
  const filtros = useMemo(
    () =>
      juntarFiltros(montarFiltros(sessao.data, negocios.param), filtrosDaTela, {
        comparar,
        semComparar,
        semPeriodo,
      }),
    [sessao.data, negocios.param, filtrosDaTela, comparar, semComparar, semPeriodo],
  );
  const filtrosConsulta = useMemo(() => filtros.consulta(valores), [filtros, valores]);
  const consultaPainel = useMemo(
    () => ({ cliente, tela, filtros: filtrosConsulta }),
    [cliente, tela, filtrosConsulta],
  );
  const chavesCartao = useMemo(
    () => filtros.noCartao(valores, (id, rotulo) => setValores((atual) => ({ ...atual, [id]: rotulo }))),
    [filtros, valores],
  );
  // um cartão troca um filtro da barra pelo id da opção (o "O que fazer em cada quadrante")
  const mudarFiltro = useCallback(
    (id: string, opcao: string | null) => {
      const filtro = filtrosDaTela.find((f) => f.id === id);
      const rotulo = filtro?.opcoes.find((o) => o.id === (opcao ?? filtro.padrao))?.rotulo;
      if (rotulo) setValores((atual) => ({ ...atual, [id]: rotulo }));
    },
    [filtrosDaTela],
  );
  const consulta = usePainel(tela, filtrosConsulta, negocios.pronta);
  const dados = consulta.data;
  // o segmento escolhido em cada Matriz RFV (Carteira de clientes), pelo id; o nome e a cor vêm do
  // cartão `rfv` (o segmento que ele não tem mais fica sem escolha)
  const [escolhidos, setEscolhidos] = useState<Record<string, string | null>>({});
  const cartoes = dados?.cartoes;
  const segmentos = useMemo(() => {
    const doCartao = (cartao: string, id: string | null): SegmentoEscolhido | null => {
      const rfv = cartoes?.find((c) => c.id === cartao);
      const s = id && rfv?.tipo === 'rfv' ? rfv.segmentos.find((x) => x.id === id) : undefined;
      return s ? { id: s.id, nome: s.nome, estilo: s.estilo } : null;
    };
    return {
      escolhidos: Object.fromEntries(Object.entries(escolhidos).map(([c, id]) => [c, doCartao(c, id)])),
      escolher: (cartao: string, id: string | null) => setEscolhidos((atual) => ({ ...atual, [cartao]: id })),
    };
  }, [escolhidos, cartoes]);
  // Ajuste durante a renderização (padrão do React para estado derivado de props), sem efeito.
  if (dados && dados.filtros !== filtrosDaTela) setFiltrosDaTela(dados.filtros);

  useTituloDaAba(titulo);
  // topo no padrão visual M3.8 (destaques ou apoios com `padrao: 'vgx'`): o cabeçalho compacto
  const compacto = dados != null && (temPadraoVgx(dados.destaques) || temPadraoVgx(dados.apoios));

  let conteudo;
  if (consulta.isPending) conteudo = <EstadoTela tipo="carregando" />;
  else if (consulta.isError)
    conteudo = (
      <EstadoDaFalha
        erro={consulta.error}
        onTentarDeNovo={() => void consulta.refetch()}
        onSair={() => void sair()}
      />
    );
  else {
    const d = consulta.data;
    const vazio = d.cartoes.length === 0 && d.destaques.length === 0 && d.kpis.length === 0;
    // sem cartões, com escopo e aviso: o painel de um setor sem nenhuma unidade dele marcada em
    // Negócios (fica só o aviso da API)
    conteudo = vazio ? (
      d.escopo && d.aviso ? (
        <Aviso aviso={d.aviso} />
      ) : (
        <EstadoTela tipo="vazio" />
      )
    ) : (
      <>
        {consulta.isPlaceholderData && (
          <AvisoCarregando texto="Carregando os filtros escolhidos…" className="painel-carregando" />
        )}
        {d.aviso && !avisoNoFim && <Aviso aviso={d.aviso} />}
        {d.destaques.length > 0 && <Destaques itens={d.destaques} />}
        {d.kpis.length > 0 && <LinhaKpis kpis={d.kpis} />}
        {d.apoios.length > 0 ? (
          <Apoios itens={d.apoios} />
        ) : (
          // no padrão M3.8, a grade de cartões já deixa o espaço embaixo
          !compacto && <div className="painel-espaco" />
        )}
        <ConsultaPainelContext.Provider value={consultaPainel}>
          <ChavesCartaoContext.Provider value={chavesCartao}>
            <MudarFiltroContext.Provider value={mudarFiltro}>
              <SegmentosContext.Provider value={segmentos}>
                <CartoesDaTela tela={tela} cartoes={d.cartoes} />
              </SegmentosContext.Provider>
            </MudarFiltroContext.Provider>
          </ChavesCartaoContext.Provider>
        </ConsultaPainelContext.Provider>
        {d.aviso && avisoNoFim && <Aviso aviso={d.aviso} />}
      </>
    );
  }

  return (
    <TelaCompacta ativa={compacto}>
      <Cabecalho
        titulo={titulo}
        pergunta={pergunta}
        atualizacao={
          // o texto pronto da API, nas telas que são o retrato do dia (o Estoque)
          dados?.frescor ??
          (dados?.dadosAte && dados.atualizadoEm
            ? formatarAtualizacao(dados.dadosAte, dados.atualizadoEm)
            : undefined)
        }
        cliente={dados?.cliente}
        negocios={{ escopo: dados?.escopo, mes: filtrosConsulta.mes }}
      />
      <BarraFiltros
        filtros={filtros.defs}
        valores={valores}
        onMudar={(id, valor) => setValores((atual) => ({ ...atual, [id]: valor }))}
        onLimpar={() => setValores((atual) => filtros.limpar(atual))}
      />
      {/* Com o filtro trocado, os números anteriores ficam esmaecidos até os novos chegarem. */}
      <section className="panel" aria-label={titulo} aria-busy={consulta.isPlaceholderData}>
        {conteudo}
        {dados && <Assinatura atualizadoEm={dados.atualizadoEm} />}
      </section>
    </TelaCompacta>
  );
}
