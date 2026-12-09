import { Bloco, BlocosLadoALado } from '../../../components/padrao/BlocosLadoALado';
import { CartaoGrande, Leitura } from '../../../components/padrao/CartaoGrande';
import { CascataCaixa } from '../../../components/padrao/CascataCaixa';
import { ItemLegenda, LegendaGrafico } from '../../../components/padrao/LegendaGrafico';
import { LinhaDeNumeros } from '../../../components/padrao/LinhaDeNumeros';
import { Trechos } from '../../../components/Trechos';
import type { CartaoReceberPagar as Dados, LegendaMensal } from '../../../contracts/receberPagar';
import { CicloDias } from './CicloDias';
import { ContasReceberPagar } from './ContasReceberPagar';
import { GraficoIdade } from './IdadeVencidos';
import { LinhaMensal } from './LinhaMensal';
import { ALTO_CICLO } from './medidas';
import { CobrarCartao, LimiteCartao, SafraCartao, SeparadorModulo } from './Tabelas';

/** Legenda das séries mês a mês: o mês fechado (linha preta), o corrente (tracejado azul) e a média. */
function LegendaDoMes({ legenda }: { legenda: LegendaMensal }) {
  return (
    <LegendaGrafico>
      <ItemLegenda marca="real" nome={legenda.fechado} />
      <ItemLegenda marca="prev" nome={legenda.atual} />
      {legenda.media && <ItemLegenda marca="rp-media" nome={legenda.media} />}
    </LegendaGrafico>
  );
}

/** Os cartões de Receber e pagar no padrão visual M3.8 (prefixo rp-), pelo `tipo`. */
export function CartaoReceberPagar({ cartao: c }: { cartao: Dados }) {
  switch (c.tipo) {
    // a mesma cascata da Visão geral (vgx-janelas), com o "i" e a caixa
    case 'rp-cascata':
      return <CascataCaixa cartao={c} largura={c.largura} className="rp-cx" />;
    case 'rp-lados':
      return <ContasReceberPagar cartao={c} />;
    case 'rp-prazos':
      return <LinhaDeNumeros grupos={c.grupos} minigrafico className={`s${c.largura}`} rotulo={c.rotulo} />;
    case 'rp-safra':
      return <SafraCartao cartao={c} />;
    case 'rp-inad12':
      return (
        <CartaoGrande
          titulo={c.titulo}
          largura={c.largura}
          explicacaoSimples={c.explicacaoSimples}
          textosDaCaixa={[c.explicacao]}
          regra={c.regra}
          telaDestino={c.telaDestino}
          status={c.status}
          className="rp-card rp-i12 rp-par"
          id={c.id}
          legenda={<LegendaDoMes legenda={c.legenda} />}
        >
          <div className="rp-par-b">
            <LinhaMensal serie={c.serie} />
            <Leitura>
              <Trechos trechos={c.leitura} />
            </Leitura>
          </div>
        </CartaoGrande>
      );
    case 'rp-idade':
      return (
        <CartaoGrande
          titulo={c.titulo}
          largura={c.largura}
          explicacaoSimples={c.explicacaoSimples}
          textosDaCaixa={[c.explicacao]}
          regra={c.regra}
          telaDestino={c.telaDestino}
          status={c.status}
          className="rp-card rp-id"
          id={c.id}
          legenda={
            <LegendaGrafico>
              {c.series.map((s) => (
                <ItemLegenda key={s.id} marca={`rp-sq ${s.tom}`} nome={s.nome} />
              ))}
            </LegendaGrafico>
          }
        >
          <GraficoIdade cartao={c} />
          <Leitura>
            <Trechos trechos={c.leitura} />
          </Leitura>
        </CartaoGrande>
      );
    case 'rp-ciclo':
      return (
        <CartaoGrande
          titulo={c.titulo}
          largura={c.largura}
          explicacaoSimples={c.explicacaoSimples}
          textosDaCaixa={[c.explicacao]}
          regra={c.regra}
          telaDestino={c.telaDestino}
          status={c.status}
          className="rp-card rp-cc"
          id={c.id}
          legenda={<LegendaDoMes legenda={c.legenda} />}
        >
          <BlocosLadoALado>
            <Bloco titulo={c.hoje.titulo} apoio={c.hoje.apoio} leitura={<Trechos trechos={c.hoje.leitura} />}>
              <CicloDias hoje={c.hoje} />
            </Bloco>
            <Bloco
              titulo={c.mensal.titulo}
              apoio={c.mensal.apoio}
              leitura={<Trechos trechos={c.mensal.leitura} />}
            >
              <LinhaMensal serie={c.mensal.serie} alto={ALTO_CICLO} />
            </Bloco>
          </BlocosLadoALado>
        </CartaoGrande>
      );
    case 'rp-modulo':
      return <SeparadorModulo cartao={c} />;
    case 'rp-cobrar':
      return <CobrarCartao cartao={c} />;
    case 'rp-limite':
      return <LimiteCartao cartao={c} />;
  }
}
