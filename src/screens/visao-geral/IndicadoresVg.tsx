import { useState } from 'react';
import { LegendaGauge } from '../../charts/Gauge';
import { GradeVgx } from '../../components/padrao/GradeVgx';
import { LinhaDeNumeros } from '../../components/padrao/LinhaDeNumeros';
import { colunasDaGrade } from '../../components/grade';
import { Segmentado } from '../../components/Segmentado';
import type { Indicador, PeriodoId, Secao } from '../../contracts/visaoGeral';
import { Acelerador } from '../../components/padrao/Acelerador';
import { fraseDaReferencia, indicadorComoItem } from './itensVg';

interface Props {
  secao: Secao;
  /** a chave Mês/Acumulado de cada indicador (fica na caixa explicativa) */
  periodos: { id: PeriodoId; rotulo: string }[];
  periodoDo: (id: string) => PeriodoId;
  onPeriodo: (id: string, periodo: PeriodoId) => void;
  /** altura do minigráfico dos cartões */
  alto?: number;
}

/**
 * Os indicadores de uma seção da Visão geral (M3.8): cartões pequenos (com o acelerador, em
 * `estiloIndicadores: 'acelerador'`) ou uma linha de números (`'linha'`). Clicar abre a caixa com a
 * explicação, a referência completa, o gráfico ampliado, as faixas do status e a chave Mês/Acumulado.
 * Com `mostrarPrimeiros`, só os primeiros aparecem; o resto abre no botão.
 */
export function IndicadoresVg({ secao, periodos, periodoDo, onPeriodo, alto }: Props) {
  const [todos, setTodos] = useState(false);
  const inds = secao.indicadores;
  const n = inds.length;
  if (n === 0) return null;
  const porNome = new Map(inds.map((ind) => [ind.nome, ind]));
  const itens = inds.map((ind) => indicadorComoItem(ind, periodoDo(ind.id)));

  const textos = (ind: Indicador | undefined) =>
    ind ? [ind.explicacao, fraseDaReferencia(ind.periodos[periodoDo(ind.id)].referencia)] : [];
  const naCaixa = (ind: Indicador | undefined) =>
    ind && (
      <div className="vgx-cx-x2">
        <span className="vgx-cx-par">Parâmetro</span>
        <LegendaGauge faixas={ind.gauge.faixas} unidade={ind.gauge.unidade} />
        {periodos.length > 1 && (
          <Segmentado
            className="tseg"
            rotulo={`Período do cartão ${ind.nome}`}
            opcoes={periodos}
            valor={periodoDo(ind.id)}
            onMudar={(p) => onPeriodo(ind.id, p)}
          />
        )}
      </div>
    );

  if (secao.estiloIndicadores === 'linha')
    return (
      <LinhaDeNumeros
        grupos={[{ itens }]}
        rotulo={`Indicadores de ${secao.titulo}`}
        textosDaCaixa={(item) => textos(porNome.get(item.rotulo))}
        naCaixa={(item) => naCaixa(porNome.get(item.rotulo))}
      />
    );

  const limite = secao.mostrarPrimeiros && secao.mostrarPrimeiros < n ? secao.mostrarPrimeiros : n;
  const visiveis = todos ? itens : itens.slice(0, limite);
  const comAcelerador = secao.estiloIndicadores === 'acelerador';
  return (
    <>
      <GradeVgx
        itens={visiveis}
        colunas={secao.colunas ?? (limite === 5 ? 5 : colunasDaGrade(limite))}
        alto={alto}
        textosDaCaixa={(_, i) => textos(inds[i])}
        naCaixa={(_, i) => naCaixa(inds[i])}
        extra={
          comAcelerador
            ? (_, i) => {
                const ind = inds[i];
                if (!ind) return null;
                const p = ind.periodos[periodoDo(ind.id)];
                return (
                  <Acelerador
                    gauge={ind.gauge}
                    ponteiro={p.ponteiro}
                    status={p.status}
                    rotuloMeta={secao.rotuloMeta}
                  />
                );
              }
            : undefined
        }
      />
      {limite < n && (
        <div className="vgx-mais-l">
          <button
            type="button"
            className="vgx-mais-ind"
            aria-expanded={todos}
            onClick={() => setTodos(!todos)}
          >
            {todos ? (secao.rotuloMenos ?? 'Ver menos') : (secao.rotuloMais ?? `Ver mais ${n - limite}`)}
          </button>
        </div>
      )}
    </>
  );
}
