import type { ItemVgx } from '../../contracts/padrao';
import type { Indicador, KpiVg, PeriodoId } from '../../contracts/visaoGeral';

/** Kpi da seção como cartão do padrão: sem `curto`, o `contexto` do contrato 1.0 vai no lugar. */
export const kpiComoItem = ({ contexto, ...k }: KpiVg): ItemVgx => ({
  padrao: 'vgx',
  ...k,
  curto: k.curto ?? contexto ?? null,
});

/** Indicador no período escolhido como cartão (ou item da linha de números) do padrão. */
export function indicadorComoItem(ind: Indicador, periodo: PeriodoId): ItemVgx {
  const p = ind.periodos[periodo];
  return {
    padrao: 'vgx',
    rotulo: ind.nome,
    valor: p.valor,
    curto: p.curto ?? p.referencia,
    delta: p.delta,
    deltaRuim: p.deltaRuim,
    status: p.status,
    explicacao: ind.explicacao,
    regra: ind.regra,
    tendencia: ind.tendencia,
    telaDestino: ind.telaDestino,
    origem: ind.origem,
  };
}

/** A referência completa do período, como frase da caixa ("Projeção contra meta de 1.120."). */
export const fraseDaReferencia = (texto: string) =>
  texto ? `${texto.charAt(0).toUpperCase()}${texto.slice(1)}${/[.!?]$/.test(texto) ? '' : '.'}` : '';
