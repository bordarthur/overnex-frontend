import { longeDaLinha, ticksLegiveis, yDoRotuloFim } from '../../../charts/geometria';
import { useLargura } from '../../../charts/useLargura';
import { Dica } from '../../../components/padrao/Dica';
import { useDicaPorPonto } from '../../../components/padrao/dicaPorPonto';
import { centrado, pontosDe } from '../../../components/padrao/geometria';
import type { SerieLinhaCl } from '../../../contracts/clientes';
import { formatoDaSerie } from './formato';

/**
 * Linha mês a mês de Clientes (o ticket médio, os itens por atendimento, o valor por item): os meses
 * fechados em preto, o mês corrente tracejado em azul até o ponto vazado (manual 6.8) e a referência que
 * vier (orçado em laranja, média em cinza tracejado) com o rótulo de duas linhas no fim. Passar o mouse
 * mostra o mês, o valor e a referência.
 */
export function LinhaCl({ serie, alto }: { serie: SerieLinhaCl; alto: number }) {
  const [ref, largura] = useLargura<HTMLDivElement>();
  return (
    <div className="vgx-ch cl-ln-ch" ref={ref}>
      {largura > 0 && serie.valores.length > 1 && <Desenho s={serie} w={largura} H={alto} />}
    </div>
  );
}

function Desenho({ s, w, H }: { s: SerieLinhaCl; w: number; H: number }) {
  const valores = s.valores;
  const n = valores.length;
  const fmt = formatoDaSerie(s.unidade, s.casas);
  const ref = s.referencia ?? null;
  const refs = ref?.valores ?? [];
  const desce = valores[n - 1]! < valores[n - 2]!;
  const P = { l: 56, r: ref ? 84 : desce ? 58 : 22, t: 26, b: 24 };
  const iw = w - P.l - P.r;
  const ih = H - P.t - P.b;
  const todos = [...valores, ...refs];
  let lo = Math.min(...todos);
  let hi = Math.max(...todos);
  const sp = hi - lo || 1;
  lo -= sp * 0.18;
  hi += sp * 0.22;
  // o eixo usa as mesmas casas do valor: nada de "1,8" duas vezes
  const ticks = ticksLegiveis(lo, hi, 3, fmt);
  const x = (i: number) => P.l + (i * iw) / (n - 1);
  const y = (v: number) => P.t + ih - ((v - lo) / (hi - lo)) * ih;
  const pts = valores.map((v, i): [number, number] => [x(i), y(v)]);
  const fechado = pts.slice(0, n - 1);
  const [ux, uy] = pts[n - 1]!;
  const [px, py] = fechado[fechado.length - 1]!;
  const refPts = refs.map((v, i): [number, number] => [x(i), y(v)]);
  const ultRef = refPts[refPts.length - 1];
  // os rótulos não encostam um no outro nem ficam atravessados pela linha de referência (manual 6.4)
  const primeiroEmbaixo = valores[1]! >= valores[0]!;
  const yPrimeiro = longeDaLinha(
    primeiroEmbaixo ? pts[0]![1] + 20 : pts[0]![1] - 10,
    refPts[0]?.[1],
    primeiroEmbaixo,
  );
  const yHoje = desce ? uy + 5 : longeDaLinha(uy - 12, ultRef?.[1], false);
  const yFim = ultRef
    ? yDoRotuloFim(ultRef[1], desce ? { topo: yHoje - 11, base: yHoje + 2 } : null, {
        topo: 0,
        base: H - P.b,
      })
    : 0;
  const cada = iw / n >= 34 ? 2 : 3;
  const orcado = ref?.tipo === 'orcado';
  const xs = pts.map((p) => p[0]);
  const { ponto, eventos } = useDicaPorPonto(xs);
  const i = ponto?.indice ?? 0;
  const aria = `${s.nome}: ${s.rotulos.map((r, k) => `${r} ${fmt(valores[k]!)}`).join(', ')}${
    ref ? `; ${ref.nome.toLowerCase()} ${ref.rotulo}` : ''
  }`;

  return (
    <>
      <svg width={w} height={H} viewBox={`0 0 ${w} ${H}`} role="img" aria-label={aria} {...eventos}>
        {ticks.map((t) => (
          <g key={t} className="vgx-grade">
            <line x1={P.l} x2={P.l + iw} y1={y(t)} y2={y(t)} />
            <text x={P.l - 8} y={y(t) + 4} textAnchor="end">
              {fmt(t)}
            </text>
          </g>
        ))}
        {ref && refPts.length > 1 && (
          <polyline className={orcado ? 'cl-l-orc' : 'cl-media'} points={pontosDe(refPts)} />
        )}
        {ref && ultRef && (
          <text className={`vgx-fim vd-fim ${orcado ? 'meta' : 'cl-fim-media'}`} x={ultRef[0] + 12} y={yFim}>
            <tspan className="vd-fim-n" x={ultRef[0] + 12}>
              {ref.nome}
            </tspan>
            <tspan className="vd-fim-v" x={ultRef[0] + 12} dy={17}>
              {ref.rotulo}
            </tspan>
          </text>
        )}
        <polyline className="vgx-l-real" points={pontosDe(fechado)} />
        <line className="vd-dz-lp" x1={px} y1={py} x2={ux} y2={uy} />
        {fechado.map(([cx, cy], k) => (
          <circle key={k} className="vgx-p-dot" cx={cx} cy={cy} r={2.4} />
        ))}
        <circle className="vgx-p-proj" cx={ux} cy={uy} r={4.5} />
        {/* 1º ponto: embaixo se a linha sobe dali, em cima se desce */}
        <text className="vd-v" x={pts[0]![0] - 4} y={yPrimeiro} textAnchor="start">
          {fmt(valores[0]!)}
        </text>
        {/* o último ponto: à direita quando a linha chega descendo; em cima e à esquerda quando sobe */}
        {desce ? (
          <text className="vgx-t-hoje" x={ux + 9} y={yHoje}>
            {fmt(valores[n - 1]!)}
          </text>
        ) : (
          <text className="vgx-t-hoje" x={ux - 8} y={yHoje} textAnchor="end">
            {fmt(valores[n - 1]!)}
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
          ref &&
            refs[i] != null && {
              rotulo: ref.nome,
              valor: fmt(refs[i]),
              classe: orcado ? 'meta' : 'cl-media',
            },
        ]}
      />
    </>
  );
}
