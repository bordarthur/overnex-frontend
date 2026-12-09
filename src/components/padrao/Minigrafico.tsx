import type { TendenciaVgx } from '../../contracts/padrao';
import type { Status } from '../../contracts/visaoGeral';
import { useLargura } from '../../charts/useLargura';
import { formatarRotulo } from '../../format';
import { Dica } from './Dica';
import { useDicaPorPonto } from './dicaPorPonto';
import { centrado, pontosDe } from './geometria';
import { classeDoStatus } from './status';
import './Grafico.css';
import './Minigrafico.css';

interface Props {
  tendencia: TendenciaVgx;
  status?: Status | null;
  /** altura do desenho: 64 no cartão, 60 na linha de números, 150 ampliado na caixa */
  alto?: number;
}

// Medidas do minigráfico do mockup (faisca, pacote 06): espaço à direita para o valor do último ponto.
const P = { l: 3, r: 54, t: 8, b: 17 };

/**
 * Minigráfico de 6 meses do padrão M3.8 (manual 5.2): realizado em linha preta de 1,9 px, referência em
 * tracejado cinza, faixa saudável (se vier), último ponto na cor do status com o valor ao lado. Com
 * `estilo: 'colunas'` (valores em R$ do Resultado): uma coluna por mês desde o zero, a última no status, e
 * a referência em traço tracejado por cima. Passar o mouse mostra o mês, o realizado e a referência.
 * Só desenha o que veio: a escala é geometria.
 */
export function Minigrafico({ tendencia, status, alto = 64 }: Props) {
  const [ref, largura] = useLargura<HTMLDivElement>();
  const temDesenho = largura > 0 && tendencia.real.length > 1;
  return (
    <div className="vgx-ch vgx-fx" ref={ref}>
      {temDesenho &&
        (tendencia.estilo === 'colunas' ? (
          <Colunas t={tendencia} status={status} alto={alto} w={largura} />
        ) : (
          <Linha t={tendencia} status={status} alto={alto} w={largura} />
        ))}
    </div>
  );
}

interface PropsDesenho {
  t: TendenciaVgx;
  status?: Status | null;
  alto: number;
  w: number;
}

/** Linhas da dica do ponto `i`: o realizado e, se houver, a referência daquele mês. */
function linhasDaDica(t: TendenciaVgx, i: number) {
  const fmt = (v: number) => formatarRotulo(v, t.unidade, t.casas);
  const ref = t.referencia?.[i];
  return [
    { rotulo: t.nomes?.real ?? 'Realizado', valor: fmt(t.real[i] ?? 0), classe: 'real' },
    ref != null && { rotulo: t.nomes?.referencia ?? 'Referência', valor: fmt(ref), classe: 'ref' },
  ];
}

function Linha({ t, status, alto: H, w }: PropsDesenho) {
  const n = t.real.length;
  const iw = w - P.l - P.r;
  const ih = H - P.t - P.b;
  const ref = t.referencia ?? [];
  const todos = [...t.real, ...ref, ...(t.faixa ?? [])].filter(
    (v): v is number => v != null && Number.isFinite(v),
  );
  let lo = Math.min(...todos);
  let hi = Math.max(...todos);
  const sp = hi - lo || Math.abs(hi) || 1;
  lo -= sp * 0.15;
  hi += sp * 0.15;
  const x = (i: number) => P.l + (i * iw) / (n - 1);
  const y = (v: number) => P.t + ih - ((v - lo) / (hi - lo)) * ih;
  const fmt = (v: number) => formatarRotulo(v, t.unidade, t.casas);
  const ultimo = t.real[n - 1] ?? 0;
  const xs = t.real.map((_, i) => x(i));
  const { ponto, eventos } = useDicaPorPonto(xs);

  let banda = null;
  if (t.faixa) {
    const y0 = y(Math.min(t.faixa[1], hi));
    const y1 = y(Math.max(t.faixa[0], lo));
    if (y1 > y0 && iw > 0)
      banda = <rect className="vgx-fx-banda" x={P.l} y={y0} width={iw} height={y1 - y0} rx={3} />;
  }
  // a referência só onde tem valor (um mês sem meta deixa o tracejado partido)
  const trechosRef: [number, number][][] = [];
  ref.forEach((v, i) => {
    if (v == null) return trechosRef.push([]);
    if (trechosRef.length === 0) trechosRef.push([]);
    trechosRef[trechosRef.length - 1]!.push([x(i), y(v)]);
  });

  return (
    <>
      <svg width={w} height={H} viewBox={`0 0 ${w} ${H}`} aria-hidden="true" {...eventos}>
        {banda}
        {trechosRef
          .filter((tr) => tr.length > 1)
          .map((tr, k) => (
            <polyline key={k} className="vgx-fx-ref" points={pontosDe(tr)} />
          ))}
        <polyline className="vgx-fx-real" points={pontosDe(t.real.map((v, i) => [x(i), y(v)]))} />
        {t.real.map((v, i) =>
          i === n - 1 ? (
            <circle key={i} className={`vgx-fx-last ${classeDoStatus(status)}`} cx={x(i)} cy={y(v)} r={4} />
          ) : (
            <circle key={i} className="vgx-fx-dot" cx={x(i)} cy={y(v)} r={2} />
          ),
        )}
        <text className="vgx-fx-vl" x={x(n - 1) + 8} y={y(ultimo) + 4}>
          {fmt(ultimo)}
        </text>
        <text className="vgx-eixo" x={P.l} y={H - 3}>
          {t.rotulos[0]}
        </text>
        <text className="vgx-eixo" x={x(n - 1)} y={H - 3} textAnchor="middle">
          {t.rotulos[n - 1]}
        </text>
        {ponto && (
          <line className="vgx-guia" x1={xs[ponto.indice]} x2={xs[ponto.indice]} y1={P.t} y2={H - P.b} />
        )}
      </svg>
      <Dica
        aberta={ponto != null}
        x={ponto?.x ?? 0}
        y={ponto?.y ?? 0}
        titulo={t.rotulos[ponto?.indice ?? 0] ?? ''}
        linhas={ponto ? linhasDaDica(t, ponto.indice) : []}
      />
    </>
  );
}

function Colunas({ t, status, alto: H, w }: PropsDesenho) {
  const Pc = { ...P, t: 10 };
  const n = t.real.length;
  const iw = w - Pc.l - Pc.r;
  const ih = H - Pc.t - Pc.b;
  const ref = t.referencia ?? [];
  const todos = [0, ...t.real, ...ref].filter((v): v is number => v != null && Number.isFinite(v));
  const lo = Math.min(...todos);
  const hi = Math.max(...todos) * 1.08 || 1;
  const passo = iw / n;
  const bw = Math.max(4, Math.min(28, passo * 0.62));
  const x = (i: number) => Pc.l + i * passo + (passo - bw) / 2;
  const y = (v: number) => Pc.t + ih - ((v - lo) / (hi - lo)) * ih;
  const fmt = (v: number) => formatarRotulo(v, t.unidade, t.casas);
  const classe = classeDoStatus(status);
  const ultimo = t.real[n - 1] ?? 0;
  const xs = t.real.map((_, i) => x(i) + bw / 2);
  const { ponto, eventos } = useDicaPorPonto(xs);
  const primeiro = t.rotulos[0] ?? '';
  const derradeiro = t.rotulos[n - 1] ?? '';

  return (
    <>
      <svg width={w} height={H} viewBox={`0 0 ${w} ${H}`} aria-hidden="true" {...eventos}>
        <line className="vgx-base" x1={Pc.l} x2={Pc.l + iw} y1={y(0)} y2={y(0)} />
        {t.real.map((v, i) => (
          <rect
            key={i}
            className={`vgx-col${i === n - 1 ? ` ult ${classe}` : ''}`}
            x={x(i)}
            y={Math.min(y(v), y(0))}
            width={bw}
            height={Math.max(1, Math.abs(y(0) - y(v)))}
            rx={2}
          />
        ))}
        {ref.map(
          (v, i) =>
            v != null && (
              <line key={i} className="vgx-col-ref" x1={x(i) - 3} x2={x(i) + bw + 3} y1={y(v)} y2={y(v)} />
            ),
        )}
        <text className="vgx-fx-vl" x={x(n - 1) + bw + 6} y={y(ultimo) + 4}>
          {fmt(ultimo)}
        </text>
        <text className="vgx-eixo" {...centrado(x(0) + bw / 2, primeiro, w, 7)} y={H - 3}>
          {primeiro}
        </text>
        <text className="vgx-eixo" {...centrado(x(n - 1) + bw / 2, derradeiro, w, 7)} y={H - 3}>
          {derradeiro}
        </text>
        {ponto && (
          <line className="vgx-guia" x1={xs[ponto.indice]} x2={xs[ponto.indice]} y1={Pc.t} y2={H - Pc.b} />
        )}
      </svg>
      <Dica
        aberta={ponto != null}
        x={ponto?.x ?? 0}
        y={ponto?.y ?? 0}
        titulo={t.rotulos[ponto?.indice ?? 0] ?? ''}
        linhas={ponto ? linhasDaDica(t, ponto.indice) : []}
      />
    </>
  );
}
