import { useMemo, useState } from 'react';
import { useTituloDaAba } from '../../app/tituloDaAba';
import { useAdiantarMeses } from '../../api/adiantar';
import { useClienteSlug } from '../../api/useClienteSlug';
import { useSessao } from '../../api/useSessao';
import { useVisaoGeral } from '../../api/useVisaoGeral';
import { estadoDe, useNegocios } from '../../app/negocios';
import { useAuth } from '../../auth/auth';
import { Assinatura } from '../../components/Assinatura';
import { AvisoCarregando } from '../../components/AvisoCarregando';
import { BarraFiltros } from '../../components/BarraFiltros';
import { Cabecalho } from '../../components/Cabecalho';
import { EstadoDaFalha, EstadoTela } from '../../components/EstadoTela';
import { TelaCompacta } from '../../components/padrao/TelaCompacta';
import { formatarAtualizacao } from '../../format';
import { montarFiltros } from './filtros';
import { SecaoVisaoGeral } from './SecaoVisaoGeral';
import './VisaoGeral.css';

const TITULO = 'Visão geral';
const PERGUNTA = 'Como está a empresa hoje, área por área, contra o orçado e a meta?';
// com mais de um negócio marcado na bandeja (mockup M3.1.0)
const PERGUNTA_NEGOCIOS = 'Como estão os negócios marcados hoje, área por área, contra o orçado e a meta?';

export function VisaoGeralTela() {
  const { sair } = useAuth();
  const cliente = useClienteSlug();
  const sessao = useSessao();
  const negocios = useNegocios();
  const filtros = useMemo(() => montarFiltros(sessao.data, negocios.param), [sessao.data, negocios.param]);
  // Só os chips que o usuário trocou; os outros ficam no padrão do FiltroDef.
  const [valores, setValores] = useState<Record<string, string>>({});
  // Na visão padrão não vai `mes`: é a mesma consulta adiantada ao entrar (adiantar.ts).
  const consultaFiltros = filtros.consulta(valores);
  const consulta = useVisaoGeral(consultaFiltros, negocios.pronta);
  useAdiantarMeses(
    cliente,
    consultaFiltros,
    sessao.data?.periodos ?? [],
    consulta.isSuccess && !consulta.isPlaceholderData && !consulta.isFetching,
  );

  useTituloDaAba(TITULO);

  const dados = consulta.data;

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
  else if (consulta.data.secoes.length === 0) conteudo = <EstadoTela tipo="vazio" />;
  else
    conteudo = (
      <>
        <div className="vg-top">
          {consulta.data.nota && <span className="vg-note">{consulta.data.nota}</span>}
          {consulta.isPlaceholderData && <AvisoCarregando texto="Carregando o período escolhido…" />}
        </div>
        {consulta.data.secoes.map((s) => (
          <SecaoVisaoGeral
            key={s.id}
            secao={s}
            periodos={consulta.data.periodos}
            unidades={consultaFiltros.unidades}
            // o "leitor" vê a escolha mas não muda (a API responderia 403)
            soLeitura={sessao.data?.papel === 'leitor'}
          />
        ))}
      </>
    );

  // topo compacto do padrão M3.8 (manual 4 e 11)
  return (
    <TelaCompacta ativa>
      <Cabecalho
        titulo={TITULO}
        pergunta={
          negocios.arvore &&
          negocios.arvore.setores
            .flatMap((s) => s.grupos)
            .filter((g) => estadoDe(g.unidades, negocios.marcadas) !== 'off').length > 1
            ? PERGUNTA_NEGOCIOS
            : PERGUNTA
        }
        atualizacao={
          dados?.dadosAte && dados.atualizadoEm
            ? formatarAtualizacao(dados.dadosAte, dados.atualizadoEm)
            : undefined
        }
        cliente={dados?.cliente}
        negocios={{ mes: consultaFiltros.mes }}
      />
      <BarraFiltros
        filtros={filtros.defs}
        valores={valores}
        onMudar={(id, valor) => setValores((atual) => ({ ...atual, [id]: valor }))}
        onLimpar={() => setValores({})}
      />
      {/* Com o filtro trocado, os números anteriores ficam esmaecidos até os novos chegarem. */}
      <section className="panel" aria-label={TITULO} aria-busy={consulta.isPlaceholderData}>
        {conteudo}
        {dados && <Assinatura atualizadoEm={dados.atualizadoEm} />}
      </section>
    </TelaCompacta>
  );
}
