import { useState } from 'react';
import { CartaoCobertura } from '../../components/CartaoCobertura';
import { CartaoProximosDias } from '../../components/CartaoProximosDias';
import { GradeVgx } from '../../components/padrao/GradeVgx';
import type { CartaoSecao, PeriodoId, Secao, Status } from '../../contracts/visaoGeral';
import { ehCartaoSecaoVgx } from '../../contracts/visaoGeralNovo';
import { CartaoSecaoVgx } from './CartaoSecaoVgx';
import { InadimplenciaVg, PagarLancadoVg } from './CartoesFinanceiroVg';
import { contarPorStatus } from './contagem';
import { FaixaSecaoVgx } from './FaixaSecaoVgx';
import { IndicadoresVg } from './IndicadoresVg';
import { kpiComoItem } from './itensVg';
import { SeletorDaSecao } from './SeletorDaSecao';

interface Props {
  secao: Secao;
  /** a chave Mês/Acumulado de cada indicador; o primeiro é o padrão */
  periodos: { id: PeriodoId; rotulo: string }[];
  /** unidades marcadas na tela, para gravar a escolha do seletor */
  unidades?: string;
  /** o papel da sessão só pode ver a escolha do seletor */
  soLeitura: boolean;
}

/**
 * Uma seção da Visão geral no padrão visual M3.8, desenhada só com o que veio no JSON: faixa (abre o
 * resumo) → cartões pequenos (kpis) → escolha salva → cartões grandes → indicadores (cartões, cartões com
 * acelerador ou linha de números). A chave Mês/Acumulado de cada indicador mora na caixa explicativa dele.
 */
export function SecaoVisaoGeral({ secao, periodos, unidades, soLeitura }: Props) {
  const idTitulo = `secao-${secao.id}`;
  const padrao = periodos[0]?.id ?? 'mes';
  // cada indicador tem a própria chave; o cartão antigo de próximos dias, o próprio modo
  const [periodoDe, setPeriodoDe] = useState<Record<string, PeriodoId>>({});
  const [modoDe, setModoDe] = useState<Record<number, string>>({});
  const periodoDo = (id: string) => periodoDe[id] ?? padrao;
  const modoDo = (i: number, modos: { id: string }[]) => modoDe[i] ?? modos[0]?.id ?? '';

  const statusDoCartao = (c: CartaoSecao, i: number): Status | null =>
    c.tipo === 'proximos-dias'
      ? (c.modos.find((m) => m.id === modoDo(i, c.modos))?.status ?? null)
      : (c.status ?? null);
  const contagem = contarPorStatus([
    ...secao.kpis.map((k) => k.status),
    ...secao.indicadores.map((ind) => ind.periodos[periodoDo(ind.id)].status),
    ...secao.cartoes.map(statusDoCartao),
  ]);
  const alto = secao.alturaGrafico ?? (secao.graficoAlto ? 92 : undefined);

  return (
    <section className={`vg-sec vgx-sec${secao.graficoAlto ? ' vgx-alto' : ''}`} aria-labelledby={idTitulo}>
      <FaixaSecaoVgx
        idTitulo={idTitulo}
        titulo={secao.titulo}
        modulo={secao.modulo}
        escopo={secao.escopo ?? null}
        resumo={secao.resumo}
        contagem={contagem}
      />
      {secao.kpis.length > 0 && <GradeVgx itens={secao.kpis.map(kpiComoItem)} alto={alto} />}
      {secao.seletor && <SeletorDaSecao seletor={secao.seletor} unidades={unidades} soLeitura={soLeitura} />}
      {secao.cartoes.map((c, i) => {
        const chave = `${c.tipo}-${i}`;
        if (ehCartaoSecaoVgx(c)) return <CartaoSecaoVgx key={chave} cartao={c} />;
        if (c.tipo === 'inadimplencia') return <InadimplenciaVg key={chave} cartao={c} />;
        if (c.tipo === 'pagar-lancado') return <PagarLancadoVg key={chave} cartao={c} />;
        // contrato 1.0 (a API de hoje): os cartões antigos continuam até o back mandar os novos
        if (c.tipo === 'cobertura') return <CartaoCobertura key={chave} cartao={c} />;
        return (
          <CartaoProximosDias
            key={chave}
            cartao={c}
            modo={modoDo(i, c.modos)}
            onModo={(m) => setModoDe((atual) => ({ ...atual, [i]: m }))}
          />
        );
      })}
      <IndicadoresVg
        secao={secao}
        periodos={periodos}
        periodoDo={periodoDo}
        onPeriodo={(id, p) => setPeriodoDe((atual) => ({ ...atual, [id]: p }))}
        alto={alto}
      />
    </section>
  );
}
