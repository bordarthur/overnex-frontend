import { useId, type ReactNode } from 'react';
import { Explicacao } from '../../components/Explicacao';
import { MarcaDagua } from '../../components/MarcaDagua';
import { CaixaExplicativa } from '../../components/padrao/CaixaExplicativa';
import { classeDoStatus } from '../../components/padrao/status';
import { propsClicavel, useCaixas } from '../../components/padrao/caixas';
import { ItemLegenda, ItensStatus, LegendaGrafico } from '../../components/padrao/LegendaGrafico';
import type { CartaoVgxAndamento } from '../../contracts/visaoGeralNovo';
import { GraficoAcumulado, GraficoMensal, GraficoPorDia } from './GraficosAndamento';

interface PropsCabecalho {
  id: string;
  titulo: string;
  explicacaoSimples?: string | null;
  legenda: ReactNode;
}

/** Cabeçalho de um gráfico do andamento: título (abre a caixa embaixo do cartão), o "i" e a legenda. */
function Cabecalho({ id, titulo, explicacaoSimples, legenda }: PropsCabecalho) {
  const caixas = useCaixas();
  const { className, ...clicavel } = propsClicavel(caixas, id);
  return (
    <div className={`vgx-gh ${className}`} {...clicavel}>
      <div className="vgx-gh-t">
        <h4>{titulo}</h4>
        {explicacaoSimples && <Explicacao titulo={titulo} texto={explicacaoSimples} />}
      </div>
      <LegendaGrafico>{legenda}</LegendaGrafico>
    </div>
  );
}

/**
 * O andamento das vendas no mês (seção Vendas, `vgx-andamento`): à esquerda o acumulado do mês; à direita,
 * depois do filete, a venda por dia útil e as vendas mês a mês. O acumulado ocupa a altura da coluna da
 * direita, com a base na mesma linha da de Vendas mês a mês. A caixa de qualquer bloco (e a do dia clicado)
 * abre embaixo dos gráficos, na largura toda. Abaixo de 1100 px, os três empilham.
 */
export function CartaoAndamento({ cartao }: { cartao: CartaoVgxAndamento }) {
  const { acumulado: a, porDia: p, mensal: m } = cartao;
  const base = useId();
  const caixas = useCaixas();
  const ids = { acum: `${base}-acum`, dia: `${base}-dia`, mes: `${base}-mes` };
  const idDia = (i: number) => `${base}-d${i}`;
  const diaAberto = p.dias.findIndex((_, i) => caixas.aberta === idDia(i));
  const dia = diaAberto >= 0 ? p.dias[diaAberto] : undefined;
  const telaDestino = cartao.telaDestino;

  const blocos = [
    { id: ids.acum, titulo: a.titulo, texto: a.explicacao },
    { id: ids.dia, titulo: p.titulo, texto: p.explicacao },
    { id: ids.mes, titulo: m.titulo, texto: m.explicacao },
  ];
  const bloco = blocos.find((b) => b.id === caixas.aberta);
  const feitos = p.dias.filter((d) => !d.futuro).map((d) => d.status);

  return (
    <article
      className="card vgx-and"
      aria-label={`${a.titulo}, ${p.titulo} e ${m.titulo}`}
      data-cartao={cartao.id}
    >
      <div className="vgx-and-h esq">
        <Cabecalho
          id={ids.acum}
          titulo={a.titulo}
          explicacaoSimples={a.explicacaoSimples}
          legenda={
            <>
              <ItemLegenda marca="vend" nome={a.legenda.realizado} />
              <ItemLegenda marca="meta" nome={a.legenda.meta} />
              <ItemLegenda marca="prev" nome={a.legenda.previsto} />
              <ItemLegenda marca="nec" nome={a.legenda.necessario} />
            </>
          }
        />
      </div>
      <div className="vgx-and-g esq">
        <GraficoAcumulado a={a} />
      </div>
      <div className="vgx-and-h dia">
        <Cabecalho
          id={ids.dia}
          titulo={p.titulo}
          explicacaoSimples={p.explicacaoSimples}
          legenda={
            <>
              <ItensStatus
                presentes={feitos}
                nomes={{
                  saudavel: p.legenda.saudavel ?? 'Bateu a meta',
                  atencao: p.legenda.atencao ?? 'Abaixo da meta',
                }}
              />
              <ItemLegenda marca={p.subiu ? 'fut' : 'fut-n'} nome={p.legenda.necessario} />
              <ItemLegenda marca="tk" nome={p.legenda.meta} />
            </>
          }
        />
      </div>
      <div className="vgx-and-g dia">
        <GraficoPorDia
          p={p}
          aberto={diaAberto >= 0 ? diaAberto : null}
          onDia={(i, alvo) => caixas.alternar(idDia(i), alvo as unknown as HTMLElement)}
        />
      </div>
      <div className="vgx-and-h mes">
        <Cabecalho
          id={ids.mes}
          titulo={m.titulo}
          explicacaoSimples={m.explicacaoSimples}
          legenda={
            <>
              <ItemLegenda marca="vend" nome={m.legenda.realizado} />
              <ItemLegenda marca="meta" nome={m.legenda.meta} />
              <ItemLegenda marca="prev" nome={m.legenda.projecao} />
            </>
          }
        />
      </div>
      <div className="vgx-and-g mes">
        <GraficoMensal m={m} />
      </div>
      {bloco && (
        <CaixaExplicativa
          id={bloco.id}
          titulo={bloco.titulo}
          textos={[bloco.texto]}
          telaDestino={telaDestino}
          onFechar={caixas.fechar}
        />
      )}
      {dia?.detalhe && (
        <CaixaExplicativa
          id={idDia(diaAberto)}
          titulo={dia.detalhe.titulo}
          textos={[dia.detalhe.texto]}
          telaDestino={telaDestino}
          onFechar={caixas.fechar}
        >
          <div className="vgx-dd">
            <div className="vgx-dd-n">
              {dia.detalhe.numeros.map((n) => (
                <div key={n.rotulo}>
                  <span>{n.rotulo}</span>
                  <b className={n.status ? `t-${classeDoStatus(n.status)}` : undefined}>{n.valor}</b>
                </div>
              ))}
            </div>
            <table className="vgx-dd-t">
              <thead>
                <tr>
                  {dia.detalhe.itens.colunas.map((c, i) => (
                    <th key={c} className={i ? 'n' : undefined}>
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {dia.detalhe.itens.linhas.map((l, k) => (
                  <tr key={k}>
                    {l.map((c, i) => (
                      <td key={i} className={i ? 'n' : undefined}>
                        {c}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CaixaExplicativa>
      )}
      <MarcaDagua variante="cartao" />
    </article>
  );
}
