import { longeDaLinha, ticksLegiveis, yDoRotuloFim } from '../../../charts/geometria';
import { Dica } from '../../../components/padrao/Dica';
import { useDicaPorPonto } from '../../../components/padrao/dicaPorPonto';
import { centrado, pontosDe } from '../../../components/padrao/geometria';
import type { SerieMensal } from '../../../contracts/receberPagar';
import { formatarRotulo, formatarValor } from '../../../format';
import { useTamanho } from './medidas';
import '../../../components/padrao/Grafico.css';
import './LinhaMensal.css';

interface Props {
  serie: SerieMensal;
  /** altura fixa; sem ela, o gráfico preenche a altura que sobra no cartão (`.rp-ln-enche`) */
  alto?: number;
}

/**
 * Linha mês a mês (Inadimplência em 12 meses, Dinheiro preso): os meses fechados em preto, o mês
 * corrente tracejado azul até o ponto vazado (manual 6.8), a média em cinza tracejado com o rótulo de duas
 * linhas no fim e os marcos com o valor. Passar o mouse mostra o mês, o valor e a média.
 */
export function LinhaMensal({ serie, alto }: Props) {
  const [ref, { w, h }] = useTamanho<HTMLDivElement>();
  const H = alto ?? h;
  return (
    <div className={`vgx-ch rp-ln-ch${alto ? '' : ' rp-ln-enche'}`} ref={ref}>
      {w > 0 && H > 0 && serie.valores.length > 1 && <Desenho s={serie} w={w} H={H} />}
    </div>
  );
}

function Desenho({ s, w, H }: { s: SerieMensal; w: number; H: number }) {
  const valores = s.valores;
  const n = valores.length;
  const fmt = (v: number) => formatarValor({ valor: v, unidade: s.unidade, casas: s.casas ?? undefined });
  const fmtEixo = (v: number) => formatarRotulo(v, s.unidade, 0);
  const media = s.media ?? null;
  const ultimo = valores[n - 1]!;
  const desce = ultimo < valores[n - 2]!;
  const P = { l: 46, r: media ? 84 : desce ? 58 : 22, t: 30, b: 24 };
  const iw = w - P.l - P.r;
  const ih = H - P.t - P.b;
  const todos = media ? [...valores, media.valor] : valores;
  let lo = Math.min(...todos);
  let hi = Math.max(...todos);
  const sp = hi - lo || 1;
  lo = s.piso != null ? Math.max(s.piso, lo - sp * 0.35) : lo - sp * 0.2;
  hi += sp * 0.22;
  // nada de rótulo repetido no eixo ("2%", "2%") quando o passo é menor que a casa mostrada
  const ticks = ticksLegiveis(lo, hi, 3, fmtEixo);
  const x = (i: number) => P.l + (i * iw) / (n - 1);
  const y = (v: number) => P.t + ih - ((v - lo) / (hi - lo)) * ih;
  const pts = valores.map((v, i): [number, number] => [x(i), y(v)]);
  const fechado = pts.slice(0, n - 1);
  const [ux, uy] = pts[n - 1]!;
  const [px, py] = fechado[fechado.length - 1]!;
  const cada = iw / n >= 34 ? 2 : 3;
  const yr = media ? y(media.valor) : 0;
  // os rótulos não encostam um no outro nem ficam atravessados pela linha da média (manual 6.4)
  const yHoje = desce ? uy + 5 : longeDaLinha(uy - 12, media ? yr : null, false);
  const yFim = media
    ? yDoRotuloFim(yr, desce ? { topo: yHoje - 11, base: yHoje + 2 } : null, { topo: 0, base: H - P.b })
    : 0;
  const xs = pts.map((p) => p[0]);
  const { ponto, eventos } = useDicaPorPonto(xs);
  const i = ponto?.indice ?? 0;
  const aria = `${s.nome}: ${s.rotulos.map((r, k) => `${r} ${fmt(valores[k]!)}`).join(', ')}${
    media ? `; ${media.nome.toLowerCase()} ${media.rotulo}` : ''
  }`;

  return (
    <>
      <svg width={w} height={H} viewBox={`0 0 ${w} ${H}`} role="img" aria-label={aria} {...eventos}>
        {ticks.map((t) => (
          <g key={t} className="vgx-grade">
            <line x1={P.l} x2={P.l + iw} y1={y(t)} y2={y(t)} />
            <text x={P.l - 8} y={y(t) + 4} textAnchor="end">
              {fmtEixo(t)}
            </text>
          </g>
        ))}
        {media && (
          <>
            <line className="rp-media" x1={P.l} x2={P.l + iw + 4} y1={yr} y2={yr} />
            <text className="vd-fim rp-fim-media" x={P.l + iw + 12} y={yFim}>
              <tspan className="vd-fim-n" x={P.l + iw + 12}>
                {media.nome}
              </tspan>
              <tspan className="vd-fim-v" x={P.l + iw + 12} dy={17}>
                {media.rotulo}
              </tspan>
            </text>
          </>
        )}
        <polyline className="vgx-l-real" points={pontosDe(fechado)} />
        <line className="vd-dz-lp" x1={px} y1={py} x2={ux} y2={uy} />
        {fechado.map(([cx, cy], k) => (
          <circle key={k} className="vgx-p-dot" cx={cx} cy={cy} r={2.4} />
        ))}
        <circle className="vgx-p-proj" cx={ux} cy={uy} r={4.5} />
        {(s.marcos ?? []).map((m) => {
          const p = pts[m.i];
          if (!p) return null;
          return (
            <g key={m.i}>
              <circle className="rp-p-marco" cx={p[0]} cy={p[1]} r={4} />
              <text
                className="vd-v"
                {...centrado(p[0], m.rotulo, P.l + iw)}
                y={longeDaLinha(p[1] + (m.embaixo ? 20 : -11), media ? yr : null, !!m.embaixo)}
              >
                {m.rotulo}
              </text>
            </g>
          );
        })}
        {/* o último ponto: à direita quando a linha chega descendo; em cima e à esquerda quando sobe */}
        {desce ? (
          <text className="vgx-t-hoje" x={ux + 9} y={yHoje}>
            {fmt(ultimo)}
          </text>
        ) : (
          <text className="vgx-t-hoje" x={ux - 8} y={yHoje} textAnchor="end">
            {fmt(ultimo)}
          </text>
        )}
        {s.rotulos.map(
          (r, k) =>
            k % cada === (n - 1) % cada && (
              <text
                key={k}
                className={`vgx-eixo${k === n - 1 ? ' forte' : ''}`}
                {...centrado(x(k), r, w - P.r + 20)}
                y={H - 6}
              >
                {r}
              </text>
            ),
        )}
        {ponto && <line className="vgx-guia" x1={xs[i]} x2={xs[i]} y1={P.t} y2={H - P.b} />}
      </svg>
      <Dica
        aberta={ponto != null}
        x={ponto?.x ?? 0}
        y={ponto?.y ?? 0}
        titulo={s.titulos?.[i] ?? s.rotulos[i] ?? ''}
        linhas={[
          { rotulo: s.nome, valor: fmt(valores[i] ?? 0), classe: i === n - 1 ? 'prev' : 'real' },
          media && { rotulo: media.nomeDica ?? media.nome, valor: media.rotulo, classe: 'rp-media' },
        ]}
      />
    </>
  );
}
