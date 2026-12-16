import { useId } from 'react';
import type { GraficoPrazo } from '../contracts/painel';
import { LinhaDica, Tooltip } from '../components/Tooltip';
import { formatarValor } from '../format';
import { useFoco } from './escala';
import { passoDosRotulos, textosSemEncostar } from './geometria';
import { useLargura } from './useLargura';
import { GradeY } from './GradeY';
import './charts.css';

interface Props {
  grafico: GraficoPrazo;
  aria: string;
  altura?: number;
}

/** A faixa de cima, com a linha do "% no prazo" em escala própria. */
const FAIXA_LINHA = 46;

/** Prazo de entrega mês a mês: barras 100% por faixa de prazo e a linha do % no prazo (Logística). */
export function Prazo(props: Props) {
  const [ref, largura] = useLargura<HTMLDivElement>();
  return (
    <div className="chart" ref={ref}>
      {largura > 0 && props.grafico.pontos.length > 0 && <Desenho {...props} largura={largura} />}
    </div>
  );
}

function Desenho({ grafico, aria, altura = 280, largura }: Props & { largura: number }) {
  const { faixas, pontos, linha } = grafico;
  const n = pontos.length;
  const { foco, mover, sair } = useFoco(n, 'faixa');
  const idHachura = useId().replace(/:/g, '');
  const pct = (v: number) => formatarValor({ valor: v, unidade: 'pct', casas: grafico.casas ?? 0 });
  const temParcial = pontos.some((p) => p.parcial);

  const W = Math.max(300, largura);
  const H = altura;
  const P = { l: 38, r: 8, t: FAIXA_LINHA + 6, b: temParcial ? 40 : 28 };
  const iw = W - P.l - P.r;
  const ih = H - P.t - P.b;
  const y = (v: number) => P.t + ih - (v / 100) * ih;
  const slot = iw / n;
  const bw = Math.min(30, slot * 0.62);
  const cx = (i: number) => P.l + slot * i + slot / 2;
  const passo = passoDosRotulos(
    pontos.map((p) => p.rotulo),
    iw,
    { minimo: 40, peloMenos: 2 },
  );
  // a linha do % no prazo, na faixa de cima (só geometria)
  const vals = pontos.map((p) => p.linha);
  const lo = Math.min(...vals);
  const hi = Math.max(...vals);
  // o ponto mais alto fica a 20 px do topo: o número em cima dele não sai do gráfico
  const py = (v: number) => 20 + (1 - (v - lo) / (hi - lo || 1)) * (FAIXA_LINHA - 28);
  const pts = pontos.map((p, i) => [cx(i), py(p.linha)] as const);
  // com pouco espaço, só os números que não encostam no vizinho, contados do último mês
  const numeros = textosSemEncostar(
    pts.map(([a, b], i) => ({ x: a, y: b - 7, texto: pct(pontos[i]!.linha) })),
  );
  const comNumero = (i: number) => numeros[i]!;
  const pontoFoco = foco ? pontos[foco.i] : undefined;

  return (
    <>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={aria}>
        <defs>
          <pattern
            id={idHachura}
            width={6}
            height={6}
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <line className="pz-hachura" x1={0} y1={0} x2={0} y2={6} />
          </pattern>
        </defs>
        <GradeY ticks={[0, 50, 100]} y={y} x1={P.l} x2={W - P.r} rotulo={(t) => `${t}%`} />
        {pontos.map((p, i) => {
          const x0 = cx(i) - bw / 2;
          let acc = 0;
          const ultimo = i === n - 1;
          return (
            <g key={i}>
              {p.valores.map((v, j) => {
                const topo = y(acc + v);
                const base = y(acc);
                acc += v;
                return (
                  <rect
                    key={j}
                    className={`pz-${faixas[j]?.estilo ?? 'critico'}${p.parcial ? ' pz-parcial' : ''}`}
                    x={x0}
                    y={topo}
                    width={bw}
                    height={Math.max(0, base - topo - (j < p.valores.length - 1 ? 1 : 0))}
                  />
                );
              })}
              {p.parcial && (
                <rect x={x0} y={y(100)} width={bw} height={y(0) - y(100)} fill={`url(#${idHachura})`} />
              )}
              {/* os rótulos contam do último mês, para o mês parcial sempre ter o seu */}
              {(n - 1 - i) % passo === 0 && (
                <text className="ax" x={cx(i)} y={H - (temParcial ? 22 : 8)} textAnchor="middle">
                  {p.rotulo}
                </text>
              )}
              {p.marca && (
                <text
                  className="ax pz-marca"
                  x={cx(i)}
                  y={H - 8}
                  textAnchor={p.parcial && ultimo ? 'end' : 'middle'}
                  dx={p.parcial && ultimo ? bw / 2 + 4 : 0}
                >
                  {p.marca}
                </text>
              )}
            </g>
          );
        })}
        <path
          className="pz-linha"
          d={'M' + pts.map(([a, b]) => `${a.toFixed(1)},${b.toFixed(1)}`).join('L')}
        />
        {pts.map(([a, b], i) => (
          <g key={i}>
            <circle className={`pz-pt${pontos[i]!.parcial ? ' parcial' : ''}`} cx={a} cy={b} r={3} />
            {comNumero(i) && (
              <text className="pz-txt" x={a} y={b - 7} textAnchor="middle">
                {pct(pontos[i]!.linha)}
              </text>
            )}
          </g>
        ))}
        <rect
          className="ov"
          x={P.l}
          y={0}
          width={iw}
          height={H - P.b}
          fill="transparent"
          onMouseMove={mover}
          onMouseLeave={sair}
        />
      </svg>
      <Tooltip aberto={pontoFoco != null} x={foco?.x ?? 0} y={foco?.y ?? 0}>
        {pontoFoco && (
          <>
            <b>{pontoFoco.titulo ?? pontoFoco.rotulo}</b>
            {faixas.map((f, j) => (
              <LinhaDica key={f.id} rotulo={f.nome} valor={pct(pontoFoco.valores[j] ?? 0)} />
            ))}
            <LinhaDica rotulo={linha.nome} valor={pct(pontoFoco.linha)} />
            {pontoFoco.entregas != null && (
              <LinhaDica
                rotulo={grafico.rotuloEntregas ?? 'Entregas'}
                valor={formatarValor({ valor: pontoFoco.entregas, unidade: 'qtd' })}
              />
            )}
          </>
        )}
      </Tooltip>
    </>
  );
}
