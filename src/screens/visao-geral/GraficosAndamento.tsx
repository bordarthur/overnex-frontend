import type { KeyboardEvent } from 'react';
import { ticksRedondos } from '../../charts/geometria';
import { useLargura } from '../../charts/useLargura';
import { Dica } from '../../components/padrao/Dica';
import { useDicaPorPonto } from '../../components/padrao/dicaPorPonto';
import { caminhoSuave, centrado, eixoSobOHoje, espalhar, pontosDe } from '../../components/padrao/geometria';
import { PadraoListrado } from '../../components/padrao/Listrado';
import { useIdListrado } from '../../components/padrao/idListrado';
import { classeDoStatus } from '../../components/padrao/status';
import type { AcumuladoAndamento, MensalAndamento, PorDiaAndamento } from '../../contracts/visaoGeralNovo';
import { formatarRotulo } from '../../format';
import { useTamanho } from './tamanho';
import '../../components/padrao/Grafico.css';

// O mesmo espaço embaixo da base nos três gráficos do andamento: a base do acumulado e a de Vendas mês a
// mês ficam na mesma linha (M3.5.7).
const BASE = 26;
const R2 = (v: number) => formatarRotulo(v, 'brl', 2);
const R0 = (v: number) => formatarRotulo(v, 'brl');

interface Fim {
  y: number;
  cls: string;
  nome: string;
  valor: string;
}

/** Rótulos do fim da linha em duas linhas (nome / valor), na cor da série, com o fio quando saem do ponto. */
function RotulosDoFim({ fim, xPonto, xr }: { fim: (Fim & { pos: number })[]; xPonto: number; xr: number }) {
  return (
    <>
      {fim.map(
        (f) =>
          Math.abs(f.pos - f.y) > 4 && (
            <path
              key={`fio-${f.cls}`}
              className={`vgx-fio ${f.cls}`}
              d={`M${xPonto + 6},${f.y.toFixed(1)} L${xPonto + 10},${f.y.toFixed(1)} L${xr - 4},${f.pos.toFixed(1)}`}
            />
          ),
      )}
      {fim.map((f) => (
        <text key={f.cls} className={`vgx-fim vgx-fim2 ${f.cls}`} x={xr} y={f.pos - 3}>
          <tspan className="vgx-fim-n" x={xr}>
            {f.nome}
          </tspan>
          <tspan className="vgx-fim-v" x={xr} dy={17}>
            {f.valor}
          </tspan>
        </text>
      ))}
    </>
  );
}

// ---------- o mês até agora (acumulado) ----------

/**
 * O acumulado do mês por dia corrido, em escadinha suavizada (manual 6.1): vendido azul, meta laranja,
 * projeção azul tracejada e "para bater a meta" vermelho tracejado, com a área vermelha clara entre os dois.
 * Faixas cinzas nos dias sem venda. Desenha pela largura e pela altura da caixa (a coluna da direita).
 */
export function GraficoAcumulado({ a }: { a: AcumuladoAndamento }) {
  const [ref, w, h] = useTamanho<HTMLDivElement>(300);
  return (
    <div className="vgx-ch vgx-acum" ref={ref}>
      {w > 0 && h > 0 && <Acumulado a={a} w={w} H={h} />}
    </div>
  );
}

function Acumulado({ a, w, H }: { a: AcumuladoAndamento; w: number; H: number }) {
  const estreito = w < 440;
  const P = { l: 8, r: estreito ? 98 : 112, t: 24, b: BASE };
  const n = a.dias.length;
  const iw = w - P.l - P.r;
  const ih = H - P.t - P.b;
  const passo = iw / n;
  const L = a.legenda;
  const vals = [...a.meta, ...a.previsto, ...a.necessario].filter((v): v is number => v != null);
  const hi = Math.max(...vals, 1) * 1.06;
  const x = (k: number) => P.l + k * passo;
  const y = (v: number) => P.t + ih - (v / hi) * ih;
  const desde = (lista: (number | null)[], i0: number) =>
    lista.flatMap((v, i): [number, number][] => (v != null && i >= i0 ? [[x(i + 1), y(v)]] : []));
  const real: [number, number][] = [[x(0), y(0)], ...desde(a.realizado, 0)];
  const meta: [number, number][] = [[x(0), y(0)], ...desde(a.meta, 0)];
  const prev = desde(a.previsto, a.hoje);
  const nec = desde(a.necessario, a.hoje);
  const ticks = ticksRedondos(0, hi, 3).filter((t) => t > 0 && t < hi);
  const ultimo = (l: [number, number][]) => l[l.length - 1] ?? [x(0), y(0)];
  const fim = espalhar(
    [
      { y: ultimo(meta)[1], cls: 'meta', nome: L.meta, valor: a.rotulos.meta },
      ...(prev.length
        ? [
            {
              y: ultimo(prev)[1],
              cls: 'prev',
              nome: estreito ? (L.previstoCurto ?? L.previsto) : L.previsto,
              valor: a.rotulos.previsto,
            },
          ]
        : []),
    ],
    40,
    P.t + 4,
    y(0) - 20,
  );
  const [hx, hy] = ultimo(real);
  const cada = Math.max(1, Math.ceil(16 / passo));
  const mostra = (i: number) => i === a.hoje || (i % cada === 0 && Math.abs(i - a.hoje) >= cada);
  const xs = a.dias.map((_, i) => x(i + 1));
  const { ponto, eventos } = useDicaPorPonto(xs);
  const i = ponto?.indice ?? 0;
  const dia = a.dias[i];
  const futuro = i > a.hoje;
  const area =
    nec.length && prev.length
      ? `${caminhoSuave(nec)} L${[...prev]
          .reverse()
          .map(([px, py]) => `${px.toFixed(1)},${py.toFixed(1)}`)
          .join(' L')} Z`
      : '';

  return (
    <>
      <svg
        width={w}
        height={H}
        viewBox={`0 0 ${w} ${H}`}
        role="img"
        aria-label={`${a.titulo}: ${L.realizado.toLowerCase()} ${a.rotulos.hoje} até hoje; ${L.previsto.toLowerCase()} ${a.rotulos.previsto}; ${L.meta.toLowerCase()} ${a.rotulos.meta}`}
        {...eventos}
      >
        {a.dias.map(
          (d, k) =>
            !d.util && (
              <rect key={`f${k}`} className="vgx-folga" x={x(k)} y={P.t} width={passo} height={ih} />
            ),
        )}
        {ticks.map((t) => {
          // o número do eixo sai quando o rótulo do realizado ("R$ 2,18 mi") cairia em cima dele
          const yt = y(t) - 5;
          const tapado = eixoSobOHoje(R0(t), P.l + 2, yt, a.rotulos.hoje, hx, hy);
          return (
            <g key={t} className="vgx-grade">
              <line x1={P.l} x2={P.l + iw} y1={y(t)} y2={y(t)} />
              {!tapado && (
                <text x={P.l + 2} y={yt}>
                  {R0(t)}
                </text>
              )}
            </g>
          );
        })}
        <line className="vgx-base" x1={P.l} x2={P.l + iw} y1={y(0)} y2={y(0)} />
        <line className="vgx-hoje" x1={hx} x2={hx} y1={P.t - 6} y2={y(0)} />
        {area && <path className="vgx-a-falta" d={area} />}
        <path className="vgx-l-meta grossa" d={caminhoSuave(meta)} />
        {nec.length > 1 && <path className="vgx-l-nec grossa" d={caminhoSuave(nec)} />}
        {prev.length > 1 && <path className="vgx-l-prev grossa" d={caminhoSuave(prev)} />}
        <path className="vgx-l-vend" d={caminhoSuave(real)} />
        <circle className="vgx-p-vend" cx={hx} cy={hy} r={5} />
        <text className="vgx-t-hoje" x={hx - 10} y={hy - 12} textAnchor="end">
          {a.rotulos.hoje}
        </text>
        <circle className="vgx-p-meta" cx={ultimo(meta)[0]} cy={ultimo(meta)[1]} r={4} />
        {prev.length > 0 && (
          <circle className="vgx-p-proj" cx={ultimo(prev)[0]} cy={ultimo(prev)[1]} r={4.5} />
        )}
        <RotulosDoFim fim={fim} xPonto={x(n)} xr={x(n) + 16} />
        {a.dias.map((d, k) => (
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
        titulo={dia ? `${dia.data}${dia.util || !L.folga ? '' : ` · ${L.folga}`}` : ''}
        linhas={[
          a.realizado[i] != null && { rotulo: L.realizado, valor: R2(a.realizado[i]!), classe: 'vend' },
          a.meta[i] != null && { rotulo: L.meta, valor: R2(a.meta[i]!), classe: 'meta' },
          futuro &&
            a.previsto[i] != null && { rotulo: L.previsto, valor: R2(a.previsto[i]!), classe: 'prev' },
          futuro &&
            a.necessario[i] != null && { rotulo: L.necessario, valor: R2(a.necessario[i]!), classe: 'nec' },
        ]}
      />
    </>
  );
}

// ---------- venda por dia útil ----------

interface PropsPorDia {
  p: PorDiaAndamento;
  /** índice do dia com a caixa aberta */
  aberto: number | null;
  /** clicar (ou Enter) num dia vendido com detalhe abre a caixa do dia */
  onDia: (i: number, alvo: SVGRectElement) => void;
}

/**
 * Venda por dia útil (o Ritmo de Vendas, compacto, manual 6.2): azul bateu a meta do dia, laranja ficou
 * abaixo (o status vem da API); o traço preto tracejado é a meta de cada dia; os dias que faltam, listrados
 * na altura da nova meta (vermelho quando subiu, cinza quando não baixou).
 */
export function GraficoPorDia(props: PropsPorDia) {
  const [ref, w] = useLargura<HTMLDivElement>();
  return (
    <div className="vgx-ch vgx-pd" ref={ref}>
      {w > 0 && <PorDia {...props} w={w} />}
    </div>
  );
}

function PorDia({ p, aberto, onDia, w }: PropsPorDia & { w: number }) {
  const H = 122;
  const P = { l: 6, r: 6, t: 26, b: BASE };
  const n = p.dias.length;
  const iw = w - P.l - P.r;
  const ih = H - P.t - P.b;
  const hi = Math.max(...p.dias.map((d) => Math.max(d.valor, d.meta)), 1) * 1.06;
  const passo = iw / n;
  const bw = Math.max(4, Math.min(22, passo * 0.62));
  const x = (i: number) => P.l + i * passo + (passo - bw) / 2;
  const y = (v: number) => P.t + ih - (v / hi) * ih;
  const futuros = p.dias.flatMap((d, i) => (d.futuro ? [i] : []));
  const f0 = futuros[0] ?? n;
  const f1 = futuros[futuros.length - 1] ?? n - 1;
  const lst = useIdListrado('crit');
  const lstN = useIdListrado('neu');
  const espaco = futuros.length ? x(f1) + bw - x(f0) + passo : 0;
  const rotNova = [p.rotulos.necessario, p.rotulos.curto].find((r) => r && r.length * 6.9 <= espaco);
  const topoFut = futuros.length
    ? Math.min(...futuros.map((i) => Math.min(y(p.dias[i]!.valor), y(p.dias[i]!.meta))))
    : 0;
  const xs = p.dias.map((_, i) => x(i) + bw / 2);
  const { ponto, eventos } = useDicaPorPonto(xs);
  const dica = ponto ? p.dias[ponto.indice] : undefined;
  const L = p.legenda;
  const tecla = (i: number) => (e: KeyboardEvent<SVGRectElement>) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    onDia(i, e.currentTarget);
  };
  const primeiro = p.dias[0];
  const derradeiro = p.dias[n - 1];

  return (
    <>
      <svg
        width={w}
        height={H}
        viewBox={`0 0 ${w} ${H}`}
        role="group"
        aria-label={`${p.titulo}: ${p.dias
          .filter((d) => !d.futuro)
          .map((d) => `${d.data} ${R0(d.valor)} (${L.meta.toLowerCase()} ${R0(d.meta)})`)
          .join(', ')}; ${p.rotulos.necessario}`}
        {...eventos}
      >
        <PadraoListrado id={lst.id} tipo="crit" />
        <PadraoListrado id={lstN.id} tipo="neu" />
        <line className="vgx-base" x1={P.l} x2={P.l + iw} y1={y(0)} y2={y(0)} />
        {p.dias.map((d, i) => {
          const comDetalhe = !d.futuro && d.detalhe != null;
          return (
            <rect
              key={`b${i}`}
              className={
                d.futuro
                  ? `vgx-b-fut${d.subiu ? '' : ' mantida'}`
                  : `vgx-b ${classeDoStatus(d.status)}${comDetalhe ? ` vgx-b-click${aberto === i ? ' vgx-on' : ''}` : ''}`
              }
              x={x(i)}
              y={y(d.valor)}
              width={bw}
              height={Math.max(1, y(0) - y(d.valor))}
              rx={2}
              style={d.futuro ? { fill: d.subiu ? lst.url : lstN.url } : undefined}
              {...(comDetalhe
                ? {
                    role: 'button',
                    tabIndex: 0,
                    'aria-label': `Abrir o dia ${d.data}`,
                    'aria-expanded': aberto === i,
                    onClick: (e) => onDia(i, e.currentTarget),
                    onKeyDown: tecla(i),
                  }
                : {})}
            />
          );
        })}
        {p.dias.map((d, i) => (
          <line
            key={`m${i}`}
            className="vgx-tk"
            x1={x(i) - 3}
            x2={x(i) + bw + 3}
            y1={y(d.meta)}
            y2={y(d.meta)}
          />
        ))}
        {rotNova && (
          <text
            className={`vgx-fim ${p.subiu ? 'nec' : 'mantida'}`}
            {...centrado((x(f0) + x(f1) + bw) / 2, rotNova, w, 6.9)}
            y={topoFut - 9}
          >
            {rotNova}
          </text>
        )}
        {primeiro && (
          <text className="vgx-eixo" x={x(0) + bw / 2} y={H - 8} textAnchor="middle">
            {primeiro.rotulo}
          </text>
        )}
        {f0 > 0 && f0 < n && (
          <text className="vgx-eixo forte" x={x(f0 - 1) + bw / 2} y={H - 8} textAnchor="middle">
            hoje
          </text>
        )}
        {derradeiro && n > 1 && (
          <text className="vgx-eixo" x={x(n - 1) + bw / 2} y={H - 8} textAnchor="middle">
            {derradeiro.rotulo}
          </text>
        )}
        {ponto && (
          <line className="vgx-guia" x1={xs[ponto.indice]} x2={xs[ponto.indice]} y1={P.t} y2={y(0)} />
        )}
      </svg>
      <Dica
        aberta={dica != null}
        x={ponto?.x ?? 0}
        y={ponto?.y ?? 0}
        titulo={dica?.data ?? ''}
        linhas={
          dica
            ? [
                {
                  rotulo: dica.futuro ? L.necessario : L.realizado,
                  valor: R0(dica.valor),
                  classe: dica.futuro ? (dica.subiu ? 'nec' : 'cinza') : `st ${classeDoStatus(dica.status)}`,
                },
                { rotulo: L.meta, valor: R0(dica.meta), classe: 'tk' },
                !dica.futuro &&
                  dica.detalhe != null && { rotulo: 'Clique para abrir o dia', valor: '', classe: 'dica' },
              ]
            : []
        }
      />
    </>
  );
}

// ---------- vendas mês a mês ----------

/** Vendas mês a mês: linha azul do vendido, meta laranja e o trecho azul tracejado até a projeção do mês. */
export function GraficoMensal({ m }: { m: MensalAndamento }) {
  const [ref, w] = useLargura<HTMLDivElement>();
  return (
    <div className="vgx-ch vgx-mm" ref={ref}>
      {w > 0 && <Mensal m={m} w={w} />}
    </div>
  );
}

function Mensal({ m, w }: { m: MensalAndamento; w: number }) {
  const H = 118;
  const estreito = w < 340;
  const P = { l: 6, r: estreito ? 98 : 112, t: 12, b: BASE };
  const n = m.rotulos.length;
  const L = m.legenda;
  const iw = w - P.l - P.r;
  const ih = H - P.t - P.b;
  const vals = [...m.real.filter((v): v is number => v != null), ...m.meta, m.projecao];
  let lo = Math.min(...vals);
  let hi = Math.max(...vals);
  const sp = hi - lo || 1;
  lo -= sp * 0.25;
  hi += sp * 0.12;
  const x = (i: number) => P.l + (i * iw) / Math.max(1, n - 1);
  const y = (v: number) => P.t + ih - ((v - lo) / (hi - lo)) * ih;
  const real = m.real.flatMap((v, i): [number, number][] => (v != null ? [[x(i), y(v)]] : []));
  const [ux, uy] = real[real.length - 1] ?? [x(0), y(m.projecao)];
  const px = x(n - 1);
  const py = y(m.projecao);
  const my = y(m.meta[n - 1] ?? m.projecao);
  const fim = espalhar(
    [
      { y: my, cls: 'meta', nome: L.meta, valor: m.rotuloMeta },
      {
        y: py,
        cls: 'prev',
        nome: estreito ? (L.projecaoCurto ?? L.projecao) : L.projecao,
        valor: m.rotuloProjecao,
      },
    ],
    38,
    P.t + 10,
    H - P.b - 14,
  );
  const xs = m.rotulos.map((_, i) => x(i));
  const { ponto, eventos } = useDicaPorPonto(xs);
  const i = ponto?.indice ?? 0;
  const ri = m.real[i];

  return (
    <>
      <svg
        width={w}
        height={H}
        viewBox={`0 0 ${w} ${H}`}
        role="img"
        aria-label={`${m.titulo}: ${m.rotulos
          .flatMap((r, k) => (m.real[k] != null ? [`${r} ${R2(m.real[k]!)}`] : []))
          .join(', ')}; ${L.projecao.toLowerCase()} de ${m.rotulos[n - 1]} ${m.rotuloProjecao}`}
        {...eventos}
      >
        <line className="vgx-base" x1={P.l} x2={P.l + iw} y1={H - P.b} y2={H - P.b} />
        <polyline className="vgx-l-meta" points={pontosDe(m.meta.map((v, k) => [x(k), y(v)]))} />
        <polyline className="vgx-l-vend fina" points={pontosDe(real)} />
        {real.map(([cx, cy], k) => (
          <circle key={k} className="vgx-p-vdot" cx={cx} cy={cy} r={2.2} />
        ))}
        <line className="vgx-l-prev" x1={ux} y1={uy} x2={px} y2={py} />
        <circle className="vgx-p-meta" cx={px} cy={my} r={3.5} />
        <circle className="vgx-p-proj" cx={px} cy={py} r={4.5} />
        <RotulosDoFim fim={fim} xPonto={px} xr={px + 16} />
        <text className="vgx-eixo" x={x(0)} y={H - 8} textAnchor="start">
          {m.rotulos[0]}
        </text>
        <text className="vgx-eixo forte" x={px} y={H - 8} textAnchor="middle">
          {m.rotulos[n - 1]}
        </text>
        {ponto && <line className="vgx-guia" x1={xs[i]} x2={xs[i]} y1={P.t} y2={H - P.b} />}
      </svg>
      <Dica
        aberta={ponto != null}
        x={ponto?.x ?? 0}
        y={ponto?.y ?? 0}
        titulo={m.rotulos[i] ?? ''}
        linhas={[
          ri != null
            ? { rotulo: L.realizado, valor: R2(ri), classe: 'vend' }
            : { rotulo: L.projecao, valor: m.rotuloProjecao, classe: 'prev' },
          m.meta[i] != null && { rotulo: L.meta, valor: R2(m.meta[i]!), classe: 'meta' },
        ]}
      />
    </>
  );
}
