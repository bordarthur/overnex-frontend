import type { GraficoEntraSai } from '../contracts/painel';
import { LinhaDica, Tooltip } from '../components/Tooltip';
import { formatarValor } from '../format';
import { formatarEixo, formatarNaDica, margemEixo, useFoco } from './escala';
import { passoDosRotulos, ticksRedondos } from './geometria';
import { useLargura } from './useLargura';
import './charts.css';

interface Props {
  grafico: GraficoEntraSai;
  aria: string;
  altura?: number;
}

/** Quem entrou (para cima), quem saiu (para baixo) e a linha do saldo, mês a mês. */
export function EntraSai(props: Props) {
  const [ref, largura] = useLargura<HTMLDivElement>();
  return (
    <div className="chart" ref={ref}>
      {largura > 0 && props.grafico.pontos.length > 0 && <Desenho {...props} largura={largura} />}
    </div>
  );
}

function Desenho({ grafico, aria, altura = 260, largura }: Props & { largura: number }) {
  const { pontos, nomes } = grafico;
  const n = pontos.length;
  const { foco, mover, sair } = useFoco(n, 'faixa');
  const eixo = formatarEixo(grafico);
  const naDica = formatarNaDica(grafico);
  const comSinal = (v: number) =>
    formatarValor(
      { valor: v, unidade: grafico.unidade, casas: grafico.casas ?? 0, sufixo: grafico.sufixo },
      { comSinal: true },
    );

  const W = Math.max(280, largura);
  const H = altura;
  const P = { l: margemEixo(grafico), r: 34, t: 20, b: 28 };
  const iw = W - P.l - P.r;
  const ih = H - P.t - P.b;

  const valores = [0, ...pontos.flatMap((p) => [p.entraram, -p.sairam, p.saldo])];
  let lo = Math.min(...valores);
  let hi = Math.max(...valores);
  const sp = hi - lo || 1;
  hi += sp * 0.06;
  lo -= sp * 0.06;
  const ticks = ticksRedondos(lo, hi, 4);
  lo = Math.min(lo, ticks[0] ?? lo);
  hi = Math.max(hi, ticks[ticks.length - 1] ?? hi);
  const y = (v: number) => P.t + ih - ((v - lo) / (hi - lo)) * ih;
  const slot = iw / n;
  const bw = Math.min(22, slot * 0.56);
  const cx = (i: number) => P.l + slot * i + slot / 2;
  const passo = passoDosRotulos(
    pontos.map((p) => p.rotulo),
    iw,
    { minimo: 44, peloMenos: 2 },
  );
  // o número em cima e embaixo de cada barra, quando há espaço
  const comRotulo = slot >= 24;
  const saldo = pontos.map((p, i) => [cx(i), y(p.saldo)] as const);
  const ultimo = saldo[n - 1];
  const pontoFoco = foco ? pontos[foco.i] : undefined;

  return (
    <>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={aria}>
        {ticks.map((t) => (
          <g key={t}>
            <line className={t === 0 ? 'ref zero' : 'gl'} x1={P.l} x2={W - P.r} y1={y(t)} y2={y(t)} />
            <text className="ax" x={P.l - 8} y={y(t) + 4} textAnchor="end">
              {eixo(t)}
            </text>
          </g>
        ))}
        {pontos.map((p, i) => (
          <g key={i}>
            <rect
              className="bar azulb"
              x={cx(i) - bw / 2}
              y={y(p.entraram)}
              width={bw}
              height={Math.max(1, y(0) - y(p.entraram))}
              rx={3}
            />
            <rect
              className="bar laranjab"
              x={cx(i) - bw / 2}
              y={y(0)}
              width={bw}
              height={Math.max(1, y(-p.sairam) - y(0))}
              rx={3}
            />
            {comRotulo && (
              <>
                <text className="bvl" x={cx(i)} y={y(p.entraram) - 4} textAnchor="middle">
                  {eixo(p.entraram)}
                </text>
                <text className="bvl" x={cx(i)} y={y(-p.sairam) + 12} textAnchor="middle">
                  {eixo(p.sairam)}
                </text>
              </>
            )}
            {i % passo === 0 && (
              <text className="ax" x={cx(i)} y={H - 8} textAnchor="middle">
                {p.rotulo}
              </text>
            )}
          </g>
        ))}
        <path
          className="es-saldo"
          d={'M' + saldo.map(([a, b]) => `${a.toFixed(1)},${b.toFixed(1)}`).join('L')}
        />
        {saldo.map(([a, b], i) => (
          <circle key={i} className="es-saldo-pt" cx={a} cy={b} r={3.2} />
        ))}
        {ultimo && (
          <text className="endlabel main" x={ultimo[0] + 8} y={ultimo[1] + 4}>
            {comSinal(pontos[n - 1]!.saldo)}
          </text>
        )}
        <rect
          className="ov"
          x={P.l}
          y={P.t}
          width={iw}
          height={ih}
          fill="transparent"
          onMouseMove={mover}
          onMouseLeave={sair}
        />
      </svg>
      <Tooltip aberto={pontoFoco != null} x={foco?.x ?? 0} y={foco?.y ?? 0}>
        {pontoFoco && (
          <>
            <b>{pontoFoco.titulo ?? pontoFoco.rotulo}</b>
            <LinhaDica rotulo={nomes.entraram} valor={naDica(pontoFoco.entraram)} />
            <LinhaDica rotulo={nomes.sairam} valor={naDica(pontoFoco.sairam)} />
            <LinhaDica rotulo={nomes.saldo} valor={comSinal(pontoFoco.saldo)} />
          </>
        )}
      </Tooltip>
    </>
  );
}
