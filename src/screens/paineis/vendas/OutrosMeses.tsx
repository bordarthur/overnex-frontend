import { useState } from 'react';
import { useLargura } from '../../../charts/useLargura';
import { Bloco, BlocosLadoALado } from '../../../components/padrao/BlocosLadoALado';
import { CartaoGrande } from '../../../components/padrao/CartaoGrande';
import { Dica, type LinhaDaDica } from '../../../components/padrao/Dica';
import { useDicaPorPonto } from '../../../components/padrao/dicaPorPonto';
import { centrado } from '../../../components/padrao/geometria';
import { useIdListrado } from '../../../components/padrao/idListrado';
import { ItemLegenda, ItensStatus, LegendaGrafico } from '../../../components/padrao/LegendaGrafico';
import { PadraoListrado } from '../../../components/padrao/Listrado';
import { classeDoStatus } from '../../../components/padrao/status';
import { Segmentado } from '../../../components/Segmentado';
import { Trechos } from '../../../components/Trechos';
import type { CartaoVdOutrosMeses, MesNoPonto } from '../../../contracts/vendas';
import type { Status } from '../../../contracts/visaoGeral';
import { pctComoVeio, pctInteiro, reais2 } from './formato';
import './Vendas.css';

/**
 * Os outros meses, no mesmo ponto: à esquerda, onde cada mês estava neste ponto (contra a meta até a data);
 * à direita, quanto cada mês rendeu do ponto ao fim (contra o que precisava), com a linha vermelha do que
 * falta agora. Chave Dias úteis × Dias corridos. Os dois blocos com a base na mesma linha (subgrid).
 */
export function OutrosMeses({ cartao: c }: { cartao: CartaoVdOutrosMeses }) {
  const [id, setId] = useState(c.modoPadrao);
  const md = c.modos.find((m) => m.id === id) ?? c.modos[0];
  if (!md) return null;
  const L = c.legenda;
  const meses = [...md.meses, md.atual];
  return (
    <CartaoGrande
      titulo={c.titulo}
      largura={c.largura}
      explicacaoSimples={c.explicacaoSimples}
      textosDaCaixa={[c.explicacao]}
      regra={c.regra}
      telaDestino={c.telaDestino}
      status={c.status}
      id={c.id}
      className="vd-om"
      legenda={
        <LegendaGrafico>
          <ItensStatus
            presentes={meses.flatMap((m) => [m.statusAte, m.statusResto])}
            nomes={{ saudavel: L.bateu, atencao: L.abaixo }}
          />
          <ItemLegenda marca="vd-proj-n" nome={L.projecao} />
          <ItemLegenda marca="vd-tk" nome={L.meta} />
        </LegendaGrafico>
      }
      controle={
        <Segmentado
          rotulo="Comparar por dias úteis ou por dias corridos"
          opcoes={c.modos.map((m) => ({ id: m.id, rotulo: m.rotulo }))}
          valor={md.id}
          onMudar={setId}
        />
      }
    >
      <BlocosLadoALado>
        <Bloco titulo={md.tituloAte} apoio={md.apoioAte} leitura={<Trechos trechos={md.leituraAte} />}>
          <ColunasMeses
            meses={meses}
            valor={(m) => m.ate}
            ref_={(m) => m.metaAte}
            rotulo={(m) => pctInteiro(m.pctAte)}
            status={(m) => m.statusAte}
            nomes={{ valor: L.vendidoAte, ref: L.metaAte, projecao: L.projecao }}
            extra={(m) => ({
              rotulo: `${pctComoVeio(m.pctAte)} ${L.pctAte}`,
              valor: m.ponto,
              classe: 'dica',
            })}
          />
        </Bloco>
        <Bloco
          titulo={md.tituloResto}
          apoio={
            <span className="vd-om-sf">
              <i className="vgx-mk vd-falta-l" aria-hidden="true" />
              {md.rotuloFalta}
            </span>
          }
          leitura={<Trechos trechos={md.leituraResto} />}
        >
          <ColunasMeses
            meses={meses}
            valor={(m) => m.resto}
            ref_={(m) => m.precisava}
            rotulo={(m) => pctInteiro(m.pctResto)}
            status={(m) => m.statusResto}
            atualListrado
            linha={md.falta}
            nomes={{ valor: L.vendidoResto, ref: L.precisava, projecao: L.projecao }}
            extra={(m) => ({ rotulo: `${m.diasResto} ${L.diasResto}`, valor: '', classe: 'dica' })}
          />
        </Bloco>
      </BlocosLadoALado>
    </CartaoGrande>
  );
}

interface PropsColunas {
  meses: MesNoPonto[];
  valor: (m: MesNoPonto) => number;
  ref_: (m: MesNoPonto) => number;
  rotulo: (m: MesNoPonto) => string;
  status: (m: MesNoPonto) => Status;
  // o mês corrente é a projeção, listrada na cor do status
  atualListrado?: boolean;
  // a linha vermelha tracejada (o que falta agora), atrás das barras
  linha?: number;
  nomes: { valor: string; ref: string; projecao: string };
  extra?: (m: MesNoPonto) => LinhaDaDica;
}

/** Colunas mês a mês contra a referência (traço preto), a cor do status em cada uma e o rótulo em cima. */
function ColunasMeses(props: PropsColunas) {
  const [ref, largura] = useLargura<HTMLDivElement>();
  return (
    <div className="vgx-ch vd-om-ch" ref={ref}>
      {largura > 0 && <DesenhoMeses {...props} w={largura} />}
    </div>
  );
}

function DesenhoMeses({
  meses,
  valor,
  ref_,
  rotulo,
  status,
  atualListrado,
  linha,
  nomes,
  extra,
  w,
}: PropsColunas & { w: number }) {
  const n = meses.length;
  const H = 184;
  const P = { l: 4, r: 4, t: 26, b: 24 };
  const iw = w - P.l - P.r;
  const ih = H - P.t - P.b;
  const passo = iw / n;
  const bw = Math.max(6, Math.min(30, passo * 0.6));
  const hi = Math.max(...meses.map((m) => Math.max(valor(m), ref_(m))), linha ?? 0) * 1.12 || 1;
  const x = (i: number) => P.l + i * passo + (passo - bw) / 2;
  const y = (v: number) => P.t + ih - (v / hi) * ih;
  const ultimo = meses[n - 1];
  const stAtual = classeDoStatus(ultimo ? status(ultimo) : null);
  const hach = useIdListrado(stAtual === 'neu' ? 'neu' : stAtual);
  const cada = passo >= 34 ? 2 : 3;
  const xs = meses.map((_, i) => x(i) + bw / 2);
  const { ponto, eventos } = useDicaPorPonto(xs);
  const m = ponto ? meses[ponto.indice] : undefined;
  const aria = meses
    .map((mm) => `${mm.rotulo}: ${reais2(valor(mm))} (${nomes.ref} ${reais2(ref_(mm))})`)
    .join('; ');

  return (
    <>
      <svg width={w} height={H} viewBox={`0 0 ${w} ${H}`} role="img" aria-label={aria} {...eventos}>
        <PadraoListrado id={hach.id} tipo={stAtual === 'neu' ? 'neu' : stAtual} />
        <line className="vgx-base" x1={P.l} x2={P.l + iw} y1={y(0)} y2={y(0)} />
        {/* a linha do que falta agora fica atrás das barras: aparece nos vãos e acima das que não chegam lá */}
        {linha != null && <line className="vd-om-falta" x1={P.l} x2={P.l + iw} y1={y(linha)} y2={y(linha)} />}
        {meses.map((mm, i) => {
          const listrado = mm.atual && atualListrado;
          return (
            <rect
              key={mm.rotulo}
              className={
                listrado ? `vd-colp vgx-lst-c ${stAtual}` : `vd-col st ${classeDoStatus(status(mm))}`
              }
              style={listrado ? { fill: hach.url } : undefined}
              x={x(i)}
              y={y(valor(mm))}
              width={bw}
              height={Math.max(1, y(0) - y(valor(mm)))}
              rx={2}
            />
          );
        })}
        {meses.map((mm, i) => (
          <line
            key={`r${i}`}
            className="vd-tk"
            x1={x(i) - 3}
            x2={x(i) + bw + 3}
            y1={y(ref_(mm))}
            y2={y(ref_(mm))}
          />
        ))}
        {meses.map((mm, i) => {
          if (!(passo >= 34 || mm.atual)) return null;
          // rótulo que cairia em cima da linha vermelha sobe para cima dela (não fica riscado)
          let topo = Math.min(y(valor(mm)), y(ref_(mm)));
          if (linha != null && topo - y(linha) < 16 && topo - y(linha) > -4) topo = y(linha);
          const texto = rotulo(mm);
          return (
            <text
              key={`t${i}`}
              className={`vd-v${mm.atual ? ' forte' : ''}`}
              {...centrado(x(i) + bw / 2, texto, w, mm.atual ? 8.5 : 6.6)}
              y={topo - 7}
            >
              {texto}
            </text>
          );
        })}
        {meses.map(
          (mm, i) =>
            (i % cada === (n - 1) % cada || mm.atual) && (
              <text
                key={`e${i}`}
                className={`vgx-eixo${mm.atual ? ' forte' : ''}`}
                {...centrado(x(i) + bw / 2, mm.rotulo, w)}
                y={H - 6}
              >
                {mm.rotulo}
              </text>
            ),
        )}
        {ponto && (
          <line className="vgx-guia" x1={xs[ponto.indice]} x2={xs[ponto.indice]} y1={P.t} y2={y(0)} />
        )}
      </svg>
      <Dica
        aberta={m != null}
        x={ponto?.x ?? 0}
        y={ponto?.y ?? 0}
        titulo={m ? `${m.rotulo}${m.atual ? ' · este mês' : ''}` : ''}
        linhas={
          m
            ? [
                {
                  rotulo: m.atual && atualListrado ? nomes.projecao : nomes.valor,
                  valor: reais2(valor(m)),
                  classe: `vd-st ${classeDoStatus(status(m))}`,
                },
                { rotulo: nomes.ref, valor: reais2(ref_(m)), classe: 'vd-tk' },
                extra?.(m),
              ]
            : []
        }
      />
    </>
  );
}
