import type { EstiloBarra, GraficoBarras } from '../contracts/painel';
import { LinhaDica, Tooltip } from '../components/Tooltip';
import { formatarEixo, formatarNaDica, margemEixo, useFoco } from './escala';
import { dominioComTicks, passoDosRotulos, textosSemEncostar } from './geometria';
import { useLargura } from './useLargura';
import { GradeY } from './GradeY';
import './charts.css';

const CLASSE_BARRA: Record<EstiloBarra, string> = {
  saudavel: 'okb',
  atencao: 'warnb',
  critico: 'critb',
  serie: '',
  'serie-media': 'sb1',
  'serie-clara': 'sb3',
  fantasma: 'ghost',
  projecao: 'projb',
  'serie-azul': 'azulb',
  'serie-laranja': 'laranjab',
};

interface Props {
  grafico: GraficoBarras;
  aria: string;
  altura?: number;
}

/** Barras agrupadas com linhas de referência (barChart do mockup). */
export function Barras(props: Props) {
  const [ref, largura] = useLargura<HTMLDivElement>();
  return (
    <div className="chart" ref={ref}>
      {largura > 0 && props.grafico.grupos.length > 0 && <Desenho {...props} largura={largura} />}
    </div>
  );
}

function Desenho({ grafico, aria, altura = 240, largura }: Props & { largura: number }) {
  const { grupos, referencias = [] } = grafico;
  const n = grupos.length;
  const { foco, mover, sair } = useFoco(n, 'faixa');
  const eixo = formatarEixo(grafico);
  const naDica = formatarNaDica(grafico);

  const W = Math.max(280, largura);
  const H = altura;
  const P = { l: margemEixo(grafico), r: 14, t: grafico.rotulosNasBarras ? 22 : 16, b: 28 };
  const iw = W - P.l - P.r;
  const ih = H - P.t - P.b;

  const valores = [
    0,
    ...grupos.flatMap((g) => g.barras.map((b) => b.valor)),
    ...referencias.map((r) => r.valor),
  ];
  // folga embaixo só com barra negativa: sem ela, as barras saem do zero
  const { lo, hi, ticks } = dominioComTicks(valores, {
    abaixo: valores.some((v) => v < 0) ? 0.06 : 0,
    acima: 0.08,
  });
  const y = (v: number) => P.t + ih - ((v - lo) / (hi - lo)) * ih;
  const slot = iw / n;
  const passo = passoDosRotulos(
    grupos.map((g) => g.rotulo),
    iw,
    { minimo: 44, peloMenos: 2 },
  );
  const grupoFoco = foco ? grupos[foco.i] : undefined;
  // onde fica cada barra do grupo (só geometria)
  const larguraBarra = (k: number) => Math.min(26, (slot * 0.7) / k);
  const inicioGrupo = (i: number, k: number) =>
    P.l + slot * i + (slot - larguraBarra(k) * k - 2 * (k - 1)) / 2;
  // o número em cima de cada barra, só os que não encostam no vizinho (contados da última barra)
  const numeros = grafico.rotulosNasBarras
    ? textosSemEncostar(
        grupos.flatMap((g, i) => {
          const k = g.barras.length;
          const bw = larguraBarra(k);
          return g.barras.map((b, j) => ({
            x: inicioGrupo(i, k) + j * (bw + 2) + bw / 2,
            y: y(Math.max(0, b.valor)) - 4,
            texto: eixo(b.valor),
          }));
        }),
      )
    : [];
  const antes = grupos.map((_, i) => grupos.slice(0, i).reduce((a, g) => a + g.barras.length, 0));

  return (
    <>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={aria}>
        <GradeY ticks={ticks} y={y} x1={P.l} x2={W - P.r} rotulo={eixo} zero />
        {grupos.map((g, i) => {
          const k = g.barras.length;
          const bw = larguraBarra(k);
          const x0 = inicioGrupo(i, k);
          return (
            <g key={i}>
              {g.barras.map((b, j) => {
                const topo = y(Math.max(0, b.valor));
                const base = y(Math.min(0, b.valor));
                const bx = x0 + j * (bw + 2);
                return (
                  <g key={j}>
                    <rect
                      className={`bar ${CLASSE_BARRA[b.estilo]}`}
                      x={bx}
                      y={topo}
                      width={bw}
                      height={Math.max(1, base - topo)}
                      rx={3}
                    />
                    {numeros[antes[i]! + j] && (
                      <text className="bvl" x={bx + bw / 2} y={topo - 4} textAnchor="middle">
                        {eixo(b.valor)}
                      </text>
                    )}
                  </g>
                );
              })}
              {i % passo === 0 && (
                <text className="ax" x={P.l + slot * i + slot / 2} y={H - 8} textAnchor="middle">
                  {g.rotulo}
                </text>
              )}
            </g>
          );
        })}
        {referencias.map((r) => (
          <line
            key={r.nome}
            className={`ref${r.estilo === 'minimo' ? ' min' : ''}`}
            x1={P.l}
            x2={W - P.r}
            y1={y(r.valor)}
            y2={y(r.valor)}
          />
        ))}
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
      <Tooltip aberto={grupoFoco != null} x={foco?.x ?? 0} y={foco?.y ?? 0}>
        {grupoFoco && (
          <>
            <b>{grupoFoco.titulo ?? grupoFoco.rotulo}</b>
            {grupoFoco.barras.map((b) => (
              <LinhaDica key={b.nome} rotulo={b.nome} valor={naDica(b.valor)} />
            ))}
            {referencias.map((r) => (
              <LinhaDica key={r.nome} rotulo={r.nome} valor={naDica(r.valor)} />
            ))}
          </>
        )}
      </Tooltip>
    </>
  );
}
