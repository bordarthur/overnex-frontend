import type { EstiloLinha, GraficoLinhas } from '../contracts/painel';
import { LinhaDica, Tooltip } from '../components/Tooltip';
import type { Status } from '../contracts/visaoGeral';
import { STATUS } from '../theme/status';
import { formatarEixo, formatarNaDica, margemEixo, useFoco } from './escala';
import { dominioComTicks, passoDosRotulos } from './geometria';
import { colocarRotulos } from './rotulosMarcas';
import { useLargura } from './useLargura';
import { GradeY } from './GradeY';
import './charts.css';

const CLASSE_LINHA: Record<EstiloLinha, string> = {
  principal: '',
  secundaria: 'l2',
  pontilhada: 'l3',
  projecao: 'l-proj',
};
// espaço em cima do gráfico, e até quanto ele cresce para caberem os rótulos dos pontos marcados
const TOPO = 18;
const TOPO_EXTRA = 45;
// o mais alto que a linha de base de um rótulo chega (12px de letra)
const TOPO_ROTULO = 12;

interface Props {
  grafico: GraficoLinhas;
  aria: string;
  altura?: number;
}

/** Várias séries com área, média, marcadores e rótulo no fim de cada linha (lineChart do mockup). */
export function Linhas(props: Props) {
  const [ref, largura] = useLargura<HTMLDivElement>();
  return (
    <div className="chart" ref={ref}>
      {largura > 0 && props.grafico.rotulos.length > 0 && <Desenho {...props} largura={largura} />}
    </div>
  );
}

function Desenho({ grafico, aria, altura = 230, largura }: Props & { largura: number }) {
  const { rotulos, series, referencia, marcadores = [], piso } = grafico;
  const n = rotulos.length;
  const { foco, mover, sair } = useFoco(n, 'ponto');
  const eixo = formatarEixo(grafico);
  const naDica = formatarNaDica(grafico);
  // espaço à direita para o rótulo no fim da linha mais longo (12px ≈ 6,6px por letra)
  const maiorFim = Math.max(0, ...series.map((s) => s.rotuloFim?.length ?? 0));
  const comFim = maiorFim > 0;

  const W = Math.max(280, largura);
  const H = altura;
  const P = {
    l: margemEixo(grafico),
    r: comFim ? Math.max(64, Math.ceil(maiorFim * 6.6) + 14) : 20,
    t: TOPO,
    b: 30,
  };
  const iw = W - P.l - P.r;

  const todos = [
    ...series.flatMap((s) => s.valores.filter((v): v is number => v != null)),
    ...(referencia ? [referencia.valor] : []),
  ];
  const { lo, hi, ticks } = dominioComTicks(todos, { abaixo: 0.06, acima: 0.1, piso: piso ?? undefined });
  const x = (i: number) => P.l + (n === 1 ? iw / 2 : (i * iw) / (n - 1));
  const passo = passoDosRotulos(rotulos, iw, { minimo: 52, peloMenos: 2 });

  // a escala do y depende do topo do desenho, que cresce quando os rótulos dos pontos marcados não
  // cabem acima da linha (dois empilhados num gráfico estreito)
  const montar = (topo: number) => {
    const ih = H - topo - P.b;
    const y = (v: number) => topo + ih - ((v - lo) / (hi - lo)) * ih;
    const caminhos = series.map((s) => {
      const pts: [number, number][] = [];
      s.valores.forEach((v, i) => {
        if (v != null) pts.push([x(i), y(v)]);
      });
      return pts;
    });
    const marcas = marcadores.flatMap((m) => {
      const v = series[m.serie]?.valores[m.i];
      if (v == null) return [];
      const linha = caminhos[m.serie] ?? [];
      const proj = series[m.serie]?.estilo === 'projecao';
      const status = classeDoStatus(series[m.serie]?.statusPontos?.[m.i]);
      return [{ chave: `${m.serie}-${m.i}`, mx: x(m.i), my: y(v), texto: m.rotulo, linha, proj, status }];
    });
    return { ih, y, caminhos, marcas, rotulosMarcas: colocarRotulos(marcas, P.l, W) };
  };
  let montado = montar(P.t);
  for (let k = 0; k < 4 && P.t < TOPO + TOPO_EXTRA; k++) {
    const falta = TOPO_ROTULO - Math.min(...montado.rotulosMarcas.map((r) => r.y));
    if (!(falta > 0)) break;
    P.t = Math.min(TOPO + TOPO_EXTRA, P.t + Math.ceil(falta) + 1);
    montado = montar(P.t);
  }
  const { ih, y, caminhos, marcas, rotulosMarcas } = montado;
  const d = (pts: [number, number][]) =>
    'M' + pts.map(([a, b]) => `${a.toFixed(1)},${b.toFixed(1)}`).join('L');
  const yBase = y(Math.max(lo, Math.min(0, hi)));

  // rótulos no fim das linhas, afastados para não se sobreporem
  const fins = series
    .map((s, k) => {
      const pts = caminhos[k] ?? [];
      const ultimo = pts[pts.length - 1];
      return s.rotuloFim && ultimo
        ? { texto: s.rotuloFim, x: ultimo[0] + 10, y: ultimo[1] + 4, principal: s.estilo === 'principal' }
        : null;
    })
    .filter((f) => f != null)
    .sort((a, b) => a.y - b.y);
  fins.forEach((f, i) => {
    const anterior = fins[i - 1];
    if (anterior && f.y - anterior.y < 15) f.y = anterior.y + 15;
  });

  // o rótulo da referência vai para o primeiro lugar sem outro rótulo (dos pontos e do fim das linhas)
  // e, se der, sem linha passando por cima: na ponta dele (direita na média, esquerda no mínimo), acima
  // da linha e depois abaixo; se não, o mais perto dela ao longo da linha
  const caixas = [
    ...marcas.map((m, k) => {
      const r = rotulosMarcas[k]!;
      return caixaDoTexto(r.x, Math.max(TOPO_ROTULO, r.y), r.ancora, m.texto.length * 7);
    }),
    ...fins.map((f) => caixaDoTexto(f.x, f.y, 'start', f.texto.length * 7)),
  ];
  const rotuloRef = (() => {
    if (!referencia) return null;
    const yr = y(referencia.valor);
    const larg = referencia.rotulo.length * 6.5;
    const dir = { x: W - P.r, ancora: 'end' } as const;
    const esq = { x: P.l + 8, ancora: 'start' } as const;
    const [ponta, outra] = referencia.estilo === 'minimo' ? [esq, dir] : [dir, esq];
    type Lugar = { x: number; y: number; ancora: 'start' | 'end' };
    const caixaDe = (l: Lugar) => caixaDoTexto(l.x, l.y, l.ancora, larg);
    const bate = (l: Lugar) => {
      const c = caixaDe(l);
      return caixas.some((o) => c.esq < o.dir + 4 && o.esq < c.dir + 4 && c.topo < o.base && o.topo < c.base);
    };
    // da ponta para a outra, de 8 em 8 px, acima e abaixo da linha da referência
    const lugares: Lugar[] = [];
    for (let d = 0; d <= iw - larg; d += 8) {
      const x = ponta.ancora === 'end' ? ponta.x - d : ponta.x + d;
      lugares.push({ ...ponta, x, y: yr - 6 }, { ...ponta, x, y: yr + 15 });
    }
    lugares.push({ ...outra, y: yr - 6 }, { ...outra, y: yr + 15 });
    const dentro = (l: Lugar) => {
      const c = caixaDe(l);
      return c.esq >= P.l && c.dir <= W - P.r + 1;
    };
    const semRotulo = lugares.filter((l) => dentro(l) && !bate(l));
    const semLinha = semRotulo.find((l) => !caminhos.some((pts) => cruzaCaixa(pts, caixaDe(l))));
    return semLinha ?? semRotulo[0] ?? lugares[0]!;
  })();

  return (
    <>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={aria}>
        <GradeY ticks={ticks} y={y} x1={P.l} x2={W - P.r} rotulo={eixo} />
        {rotulos.map((r, i) =>
          i % passo === 0 ? (
            <text key={i} className="ax" x={x(i)} y={H - 8} textAnchor="middle">
              {r}
            </text>
          ) : null,
        )}
        {referencia && rotuloRef && (
          // `minimo`: laranja, com o rótulo à esquerda (caixa mínimo); `media`: cinza, à direita
          <>
            <line
              className={referencia.estilo === 'minimo' ? 'ref min' : 'ref'}
              x1={P.l}
              x2={W - P.r}
              y1={y(referencia.valor)}
              y2={y(referencia.valor)}
            />
            <text
              className={referencia.estilo === 'minimo' ? 'reflabel min' : 'reflabel'}
              x={rotuloRef.x}
              y={rotuloRef.y}
              textAnchor={rotuloRef.ancora}
            >
              {referencia.rotulo}
            </text>
          </>
        )}
        {series.map((s, k) => {
          const pts = caminhos[k] ?? [];
          if (pts.length === 0) return null;
          const status = s.statusPontos?.filter((_, i) => s.valores[i] != null);
          const primeiro = pts[0]!;
          const ultimo = pts[pts.length - 1]!;
          return (
            <g key={s.nome}>
              {s.area && (
                <path
                  className="area"
                  d={`${d(pts)}L${ultimo[0].toFixed(1)},${yBase}L${primeiro[0].toFixed(1)},${yBase}Z`}
                />
              )}
              {trechosPorStatus(pts, status).map((t, i) => (
                <path
                  key={i}
                  className={[`ln ${CLASSE_LINHA[s.estilo]}`, classeDoStatus(t.status)]
                    .filter(Boolean)
                    .join(' ')}
                  d={d(t.pts)}
                />
              ))}
            </g>
          );
        })}
        {marcas.map((m, k) => {
          // sempre acima da linha (ver colocarRotulos)
          const r = rotulosMarcas[k]!;
          return (
            <g key={m.chave}>
              <circle
                className={['mk', m.proj && 'mk-proj', m.status].filter(Boolean).join(' ')}
                cx={m.mx}
                cy={m.my}
                r={4.5}
              />
              <text className="mklabel" x={r.x} y={Math.max(TOPO_ROTULO, r.y)} textAnchor={r.ancora}>
                {m.texto}
              </text>
            </g>
          );
        })}
        {fins.map((f) => (
          <text key={f.texto} className={`endlabel${f.principal ? ' main' : ''}`} x={f.x} y={f.y}>
            {f.texto}
          </text>
        ))}
        {foco && <line className="guide on" x1={x(foco.i)} x2={x(foco.i)} y1={P.t} y2={P.t + ih} />}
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
      <Tooltip aberto={foco != null} x={foco?.x ?? 0} y={foco?.y ?? 0}>
        {foco && (
          <>
            <b>{grafico.titulos?.[foco.i] ?? rotulos[foco.i]}</b>
            {series.map((s) => {
              const v = s.valores[foco.i];
              return v == null ? null : <LinhaDica key={s.nome} rotulo={s.nome} valor={naDica(v)} />;
            })}
          </>
        )}
      </Tooltip>
    </>
  );
}

const classeDoStatus = (status: Status | null | undefined) => status && `st-${STATUS[status].classe}`;

/**
 * A linha cortada onde a cor muda: cada trecho tem o status do ponto em que termina, e os seguidos de
 * mesmo status viram um só (o tracejado não recomeça). Sem `status`, a linha inteira, na cor da série.
 */
function trechosPorStatus(pts: [number, number][], status?: (Status | null)[]) {
  const trechos: { status?: Status | null; pts: [number, number][] }[] = [];
  if (!status || pts.length < 2) return [{ status: status?.[0], pts }];
  for (let k = 1; k < pts.length; k++) {
    const atual = trechos[trechos.length - 1];
    if (atual && atual.status === status[k]) atual.pts.push(pts[k]!);
    else trechos.push({ status: status[k], pts: [pts[k - 1]!, pts[k]!] });
  }
  return trechos;
}

/** A caixa de um texto de uma linha (12 px de altura acima da linha de base), pela âncora. */
function caixaDoTexto(x: number, base: number, ancora: 'start' | 'middle' | 'end', largura: number) {
  const esq = ancora === 'end' ? x - largura : ancora === 'middle' ? x - largura / 2 : x;
  return { esq, dir: esq + largura, topo: base - 12, base: base + 2 };
}

/** Se a linha (pontos em pixels) passa por dentro da caixa: amostra cada trecho a cada 2 px. */
function cruzaCaixa(pts: [number, number][], c: { esq: number; dir: number; topo: number; base: number }) {
  for (let k = 1; k < pts.length; k++) {
    const [x0, y0] = pts[k - 1]!;
    const [x1, y1] = pts[k]!;
    const passos = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 2));
    for (let p = 0; p <= passos; p++) {
      const px = x0 + ((x1 - x0) * p) / passos;
      const py = y0 + ((y1 - y0) * p) / passos;
      if (px >= c.esq && px <= c.dir && py >= c.topo && py <= c.base) return true;
    }
  }
  return false;
}
