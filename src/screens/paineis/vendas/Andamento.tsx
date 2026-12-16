import { useState } from 'react';
import { ticksRedondos } from '../../../charts/geometria';
import { useLargura } from '../../../charts/useLargura';
import { CartaoGrande } from '../../../components/padrao/CartaoGrande';
import { Dica } from '../../../components/padrao/Dica';
import { useDicaPorPonto } from '../../../components/padrao/dicaPorPonto';
import { caminhoSuave, eixoSobOHoje, espalhar } from '../../../components/padrao/geometria';
import { ItemLegenda, LegendaGrafico } from '../../../components/padrao/LegendaGrafico';
import { Segmentado } from '../../../components/Segmentado';
import type { CartaoVdAndamento, DiaCorrido, ReguaMes, VisaoAndamento } from '../../../contracts/vendas';
import { formatoDaEscala } from './formato';
import './Vendas.css';

/**
 * Como o mês está andando (manual 5.9 e 6.1): a régua do mês (vendido azul, projeção listrada, falta em
 * vermelho listrado, até a supermeta) e o acumulado dia a dia, com a chave Valor / Volume.
 */
export function Andamento({ cartao: c }: { cartao: CartaoVdAndamento }) {
  const [id, setId] = useState(c.visoes[0]?.id ?? '');
  const visao = c.visoes.find((v) => v.id === id) ?? c.visoes[0];
  if (!visao) return null;
  const L = c.legenda;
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
      className="vd-and"
      legenda={
        <LegendaGrafico>
          <ItemLegenda marca="vd-real" nome={L.realizado} />
          <ItemLegenda marca="meta" nome={L.meta} />
          <ItemLegenda marca="prev" nome={L.previsto} />
          {visao.acumulado.necessario && <ItemLegenda marca="nec" nome={L.necessario} />}
        </LegendaGrafico>
      }
      controle={
        c.visoes.length > 1 && (
          <Segmentado
            rotulo="Ver em valor ou em volume"
            opcoes={c.visoes.map((v) => ({ id: v.id, rotulo: v.rotulo }))}
            valor={visao.id}
            onMudar={setId}
          />
        )
      }
    >
      <div className="vd-and-b">
        <ReguaDoMes regua={visao.regua} />
        <GraficoAcumulado cartao={c} visao={visao} />
      </div>
    </CartaoGrande>
  );
}

/** Régua do mês: do zero à supermeta (o cinza da direita). Meta em cima, projeção embaixo; listrados sem fundo. */
export function ReguaDoMes({ regua }: { regua: ReguaMes }) {
  const pos = (v: number) => Math.min(100, (v / regua.max) * 100);
  const aria = `${regua.trechos.map((t) => `${t.rotulo}: ${t.valor}`).join('; ')}; ${regua.fim}`;
  return (
    <div className="vd-rg">
      <div className="vd-rg-bar" role="img" aria-label={aria}>
        {regua.trechos.map((t) => (
          <span
            key={t.estilo}
            className={`vd-rg-t ${t.estilo}`}
            style={{ left: `${pos(t.de)}%`, width: `${Math.max(0, pos(t.ate) - pos(t.de))}%` }}
          />
        ))}
        {regua.marcas.map((m) => (
          <i
            key={m.classe}
            className={`vd-rg-mk ${m.classe} ${m.lado}${m.valor / regua.max > 0.75 ? ' fim' : ''}`}
            style={{ left: `${pos(m.valor)}%` }}
          >
            <em>{m.rotulo}</em>
          </i>
        ))}
      </div>
      <div className="vd-rg-leg">
        {regua.trechos.map((t) => (
          <span key={t.estilo} className={t.estilo}>
            <i aria-hidden="true" />
            {t.rotulo} <b>{t.valor}</b>
          </span>
        ))}
        <span className="vd-rg-fim">{regua.fim}</span>
      </div>
    </div>
  );
}

/** O acumulado do mês, um ponto por dia corrido: desenha pela largura do cartão. */
function GraficoAcumulado({ cartao, visao }: { cartao: CartaoVdAndamento; visao: VisaoAndamento }) {
  const [ref, largura] = useLargura<HTMLDivElement>();
  return (
    <div className="vgx-ch vd-acum" ref={ref}>
      {largura > 0 && <Acumulado cartao={cartao} visao={visao} w={largura} />}
    </div>
  );
}

type Ponto = [number, number];

function Acumulado({ cartao, visao, w }: { cartao: CartaoVdAndamento; visao: VisaoAndamento; w: number }) {
  const a = visao.acumulado;
  const dias: DiaCorrido[] = cartao.dias;
  const L = cartao.legenda;
  const curta = cartao.legendaCurta;
  const estreito = w < 620;
  const H = estreito ? 300 : 360;
  // rótulos do fim em duas linhas (nome / valor): 112 px à direita (98 no celular)
  const P = { l: 8, r: estreito ? 98 : 112, t: 24, b: 28 };
  const n = dias.length;
  const iw = w - P.l - P.r;
  const ih = H - P.t - P.b;
  const passo = iw / n;
  const fmt = formatoDaEscala(visao.unidade, visao.casas, visao.sufixo);
  const eixo = formatoDaEscala(visao.unidade, undefined, visao.sufixo);
  const hi = Math.max(...a.supermeta) * 1.05 || 1;
  const x = (k: number) => P.l + k * passo;
  const y = (v: number) => P.t + ih - (v / hi) * ih;
  const serie = (lista: (number | null)[], i0 = 0): Ponto[] =>
    lista.flatMap((v, i) => (v != null && i >= i0 ? [[x(i + 1), y(v)] as Ponto] : []));
  const zero: Ponto[] = [[x(0), y(0)]];
  const real = [...zero, ...serie(a.realizado)];
  const meta = [...zero, ...serie(a.meta)];
  const sup = [...zero, ...serie(a.supermeta)];
  const prev = serie(a.previsto, a.hoje);
  const nec = a.necessario ? serie(a.necessario, a.hoje) : null;
  const ult = (l: Ponto[]): Ponto => l[l.length - 1] ?? [x(0), y(0)];
  const ticks = ticksRedondos(0, hi, 3).filter((t) => t > 0 && t < hi);
  const [hx, hy] = ult(real);
  const r = a.rotulos;
  const fim = espalhar(
    [
      {
        y: ult(sup)[1],
        cls: 'sup',
        nome: estreito ? (curta?.supermeta ?? L.supermeta) : L.supermeta,
        valor: r.supermeta,
      },
      { y: ult(meta)[1], cls: 'meta', nome: estreito ? (curta?.meta ?? L.meta) : L.meta, valor: r.meta },
      ...(prev.length
        ? [
            {
              y: ult(prev)[1],
              cls: 'prev',
              nome: estreito ? (curta?.previsto ?? L.previsto) : L.previsto,
              valor: r.previsto,
            },
          ]
        : []),
    ],
    36,
    P.t + 4,
    y(0) - 20,
  );
  const xr = x(n) + 16;
  const cada = Math.max(1, Math.ceil(16 / passo));
  const mostra = (i: number) => i === a.hoje || (i % cada === 0 && Math.abs(i - a.hoje) >= cada);
  const xs = dias.map((_, i) => x(i + 1));
  const { ponto, eventos } = useDicaPorPonto(xs);
  const i = ponto?.indice ?? 0;
  const vReal = a.realizado[i];
  const vPrev = a.previsto[i];
  const vNec = a.necessario?.[i];
  const vMeta = a.meta[i];
  const vSup = a.supermeta[i];
  const pontoProj = ult(prev);

  return (
    <>
      <svg
        width={w}
        height={H}
        viewBox={`0 0 ${w} ${H}`}
        role="img"
        aria-label={`Acumulado do mês: ${L.realizado.toLowerCase()} ${r.hoje} até hoje; ${L.previsto.toLowerCase()} ${r.previsto}; ${L.meta.toLowerCase()} ${r.meta}; ${L.supermeta.toLowerCase()} ${r.supermeta}`}
        {...eventos}
      >
        {dias.map(
          (d, k) =>
            !d.util && <rect key={k} className="vgx-folga" x={x(k)} y={P.t} width={passo} height={ih} />,
        )}
        {ticks.map((t) => (
          <g key={t} className="vgx-grade">
            <line x1={P.l} x2={P.l + iw} y1={y(t)} y2={y(t)} />
            {/* o número do eixo sai quando o rótulo do realizado cairia em cima dele */}
            {!eixoSobOHoje(eixo(t), P.l + 2, y(t) - 5, r.hoje, hx, hy) && (
              <text x={P.l + 2} y={y(t) - 5}>
                {eixo(t)}
              </text>
            )}
          </g>
        ))}
        <line className="vgx-base" x1={P.l} x2={P.l + iw} y1={y(0)} y2={y(0)} />
        <line className="vgx-hoje" x1={hx} x2={hx} y1={P.t - 6} y2={y(0)} />
        {nec && nec.length > 1 && (
          <path
            className="vgx-a-falta"
            d={`${caminhoSuave(nec)} L${[...prev]
              .reverse()
              .map(([px, py]) => `${px.toFixed(1)},${py.toFixed(1)}`)
              .join(' L')} Z`}
          />
        )}
        {/* a supermeta não tem linha: só o ponto e o rótulo cinza no fim */}
        <path className="vd-l-meta" d={caminhoSuave(meta)} />
        {nec && <path className="vd-l-nec" d={caminhoSuave(nec)} />}
        <path className="vd-l-prev" d={caminhoSuave(prev)} />
        <path className="vd-l-real" d={caminhoSuave(real)} />
        <circle className="vd-p-real" cx={hx} cy={hy} r={5} />
        <text className="vgx-t-hoje" x={hx - 10} y={hy - 12} textAnchor="end">
          {r.hoje}
        </text>
        <circle className="vd-p-sup" cx={ult(sup)[0]} cy={ult(sup)[1]} r={3} />
        <circle className="vgx-p-meta" cx={ult(meta)[0]} cy={ult(meta)[1]} r={4} />
        {prev.length > 0 && <circle className="vgx-p-proj" cx={pontoProj[0]} cy={pontoProj[1]} r={4.5} />}
        {/* fio fino do ponto ao rótulo, quando o rótulo teve de sair do lado do ponto */}
        {fim.map(
          (f) =>
            Math.abs(f.pos - f.y) > 4 && (
              <path
                key={`fio-${f.cls}`}
                className={`vd-fio ${f.cls}`}
                d={`M${x(n) + 6},${f.y.toFixed(1)} L${x(n) + 10},${f.y.toFixed(1)} L${xr - 4},${f.pos.toFixed(1)}`}
              />
            ),
        )}
        {fim.map((f) => (
          <text key={f.cls} className={`vgx-fim vd-fim ${f.cls}`} x={xr} y={f.pos - 3}>
            <tspan className="vd-fim-n" x={xr}>
              {f.nome}
            </tspan>
            <tspan className="vd-fim-v" x={xr} dy={17}>
              {f.valor}
            </tspan>
          </text>
        ))}
        {dias.map((d, k) => (
          <text
            key={`d${k}`}
            className={`vgx-dia${k === a.hoje ? ' hoje' : ''}${d.util ? '' : ' folga'}`}
            x={x(k) + passo / 2}
            y={H - 8}
            textAnchor="middle"
          >
            {mostra(k) ? d.rotulo : ''}
          </text>
        ))}
        <text className="vgx-eixo forte" x={hx} y={P.t - 10} textAnchor="middle">
          hoje
        </text>
        {ponto && <line className="vgx-guia" x1={xs[i]} x2={xs[i]} y1={P.t} y2={y(0)} />}
      </svg>
      <Dica
        aberta={ponto != null}
        x={ponto?.x ?? 0}
        y={ponto?.y ?? 0}
        titulo={dias[i]?.titulo ?? ''}
        linhas={[
          vReal != null && { rotulo: L.realizado, valor: fmt(vReal), classe: 'vd-real' },
          vMeta != null && { rotulo: L.meta, valor: fmt(vMeta), classe: 'meta' },
          vSup != null && { rotulo: L.supermeta, valor: fmt(vSup), classe: 'vd-sup' },
          i > a.hoje && vPrev != null && { rotulo: L.previsto, valor: fmt(vPrev), classe: 'prev' },
          i > a.hoje && vNec != null && { rotulo: L.necessario, valor: fmt(vNec), classe: 'nec' },
        ]}
      />
    </>
  );
}
