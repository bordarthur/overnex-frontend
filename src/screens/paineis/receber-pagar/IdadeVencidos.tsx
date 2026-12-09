import { ticksRedondos } from '../../../charts/geometria';
import { useLargura } from '../../../charts/useLargura';
import { Dica } from '../../../components/padrao/Dica';
import { useDicaPorPonto } from '../../../components/padrao/dicaPorPonto';
import { centrado } from '../../../components/padrao/geometria';
import type { CartaoRpIdade } from '../../../contracts/receberPagar';
import { formatarMoeda, formatarPct } from '../../../format';
import '../../../components/padrao/Grafico.css';
import './IdadeVencidos.css';

const ALTO = 260;

/**
 * Idade dos vencidos mês a mês (manual 6.10): colunas empilhadas nas faixas da barra de idade, o mais novo
 * embaixo, com o total da API em cima (um sim, outro não quando o passo é curto; o último sempre).
 */
export function GraficoIdade({ cartao }: { cartao: CartaoRpIdade }) {
  const [ref, largura] = useLargura<HTMLDivElement>();
  return (
    <div className="vgx-ch rp-id-ch" ref={ref}>
      {largura > 0 && cartao.rotulos.length > 0 && <Desenho c={cartao} w={largura} />}
    </div>
  );
}

function Desenho({ c, w }: { c: CartaoRpIdade; w: number }) {
  const H = ALTO;
  const P = { l: 78, r: 8, t: 28, b: 24 };
  const n = c.rotulos.length;
  const iw = w - P.l - P.r;
  const ih = H - P.t - P.b;
  const passo = iw / n;
  const bw = Math.max(10, Math.min(46, passo * 0.56));
  const maior = Math.max(0, ...c.totais);
  const ticks = ticksRedondos(0, maior * 1.1 || 1, 3);
  // a última linha da grade fica acima da maior coluna (o total cabe embaixo dela)
  const passoTick = (ticks[1] ?? 1) - (ticks[0] ?? 0) || 1;
  while ((ticks[ticks.length - 1] ?? 0) < maior * 1.08)
    ticks.push((ticks[ticks.length - 1] ?? 0) + passoTick);
  const hi = ticks[ticks.length - 1] || 1;
  const x = (i: number) => P.l + i * passo + (passo - bw) / 2;
  const y = (v: number) => P.t + ih - (v / hi) * ih;
  const cada = passo >= 72 ? 1 : passo >= 40 ? 2 : passo >= 28 ? 3 : 4;
  const mostra = (i: number) => i % cada === (n - 1) % cada;
  const xs = c.rotulos.map((_, i) => x(i) + bw / 2);
  const { ponto, eventos } = useDicaPorPonto(xs);
  const k = ponto?.indice ?? 0;
  // de baixo para cima: cada parte começa onde a de baixo terminou (só desenho)
  const pilhas = c.rotulos.map((_, i) =>
    c.series.reduce<{ tom: string; de: number; ate: number }[]>((partes, s) => {
      const de = partes[partes.length - 1]?.ate ?? 0;
      partes.push({ tom: s.tom, de, ate: de + (s.valores[i] ?? 0) });
      return partes;
    }, []),
  );

  return (
    <>
      <svg
        width={w}
        height={H}
        viewBox={`0 0 ${w} ${H}`}
        role="img"
        aria-label={`${c.titulo}: ${c.rotulos.map((r, i) => `${r} ${formatarMoeda(c.totais[i] ?? 0)}`).join(', ')}`}
        {...eventos}
      >
        {ticks.map((t) => (
          <g key={t} className="vgx-grade">
            <line x1={P.l} x2={P.l + iw} y1={y(t)} y2={y(t)} />
            <text x={P.l - 8} y={y(t) + 4} textAnchor="end">
              {formatarMoeda(t)}
            </text>
          </g>
        ))}
        {pilhas.map((partes, i) => (
          <g key={i}>
            {partes.map((p) => (
              <rect
                key={p.tom}
                className={`rp-id-s ${p.tom}`}
                x={x(i)}
                y={y(p.ate)}
                width={bw}
                height={Math.max(0, y(p.de) - y(p.ate))}
              />
            ))}
          </g>
        ))}
        <line className="vgx-base" x1={P.l} x2={P.l + iw} y1={y(0)} y2={y(0)} />
        {c.totais.map((t, i) => {
          if (!mostra(i)) return null;
          const texto = formatarMoeda(t);
          return (
            <text
              key={i}
              className={`vd-v${i === n - 1 ? ' forte' : ''}`}
              {...centrado(x(i) + bw / 2, texto, P.l + iw, i === n - 1 ? 8.5 : 6.6)}
              y={y(t) - 7}
            >
              {texto}
            </text>
          );
        })}
        {c.rotulos.map(
          (r, i) =>
            mostra(i) && (
              <text
                key={i}
                className={`vgx-eixo${i === n - 1 ? ' forte' : ''}`}
                {...centrado(x(i) + bw / 2, r, P.l + iw)}
                y={H - 6}
              >
                {r}
              </text>
            ),
        )}
        {ponto && <line className="vgx-guia" x1={xs[k]} x2={xs[k]} y1={P.t} y2={y(0)} />}
      </svg>
      <Dica
        aberta={ponto != null}
        x={ponto?.x ?? 0}
        y={ponto?.y ?? 0}
        titulo={c.rotulos[k] ?? ''}
        linhas={[
          ...[...c.series].reverse().map((s) => ({
            rotulo: s.nome,
            valor: `${formatarMoeda(s.valores[k] ?? 0)} · ${formatarPct(s.participacoes[k] ?? 0, 1)}`,
            classe: `rp-st ${s.tom}`,
          })),
          { rotulo: c.rotuloTotal, valor: formatarMoeda(c.totais[k] ?? 0), classe: 'vd-txt' },
        ]}
      />
    </>
  );
}
