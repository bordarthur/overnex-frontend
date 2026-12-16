import { useLargura } from '../../charts/useLargura';
import type { Indicador, Status } from '../../contracts/visaoGeral';
import { formatarRotulo } from '../../format';
import { STATUS } from '../../theme/status';
import { classeDoStatus } from './status';
import './Acelerador.css';

interface Props {
  gauge: Indicador['gauge'];
  ponteiro: number;
  status?: Status | null;
  /** o nome da referência ("orçado"), antes do valor dela embaixo do arco */
  rotuloMeta?: string | null;
}

const ESPESSURA = 20;
const VAO = 0.008;

/**
 * Acelerador do cartão das linhas de custo da Visão geral e dos cartões de exemplo do site (manual 5.8): o arco com as faixas do status (a do ponteiro acesa,
 * as outras a 22%), o ponteiro preto com o miolo na cor do status, o traço preto da referência, o mínimo e o
 * máximo nas pontas, o status escrito e a referência embaixo. Faixas, ponteiro e status vêm da API; aqui é só
 * a posição no arco.
 */
export function Acelerador({ gauge: g, ponteiro, status, rotuloMeta }: Props) {
  const [ref, w] = useLargura<HTMLDivElement>();
  return (
    <div className="vgx-ch vgx-ac" ref={ref}>
      {w > 0 && <Arco w={w} g={g} ponteiro={ponteiro} status={status} rotuloMeta={rotuloMeta ?? 'orçado'} />}
      {/* fora do SVG para quebrar linha: a API pode mandar uma frase longa no lugar de "orçado" */}
      {w > 0 && (
        <p className="vgx-ac-mt" aria-hidden="true">
          {rotuloMeta ?? 'orçado'} {formatarRotulo(g.meta, g.unidade, g.unidade === 'pct' ? 1 : 0)}
        </p>
      )}
    </div>
  );
}

function Arco({
  w,
  g,
  ponteiro,
  status,
  rotuloMeta,
}: {
  w: number;
  g: Indicador['gauge'];
  ponteiro: number;
  status?: Status | null;
  rotuloMeta: string;
}) {
  const r = Math.max(46, Math.min((w - 16) / 2, 86));
  const cx = w / 2;
  const cy = r + 6;
  const H = cy + 30;
  const fr = (v: number) => Math.min(1, Math.max(0, (v - g.min) / (g.max - g.min || 1)));
  const pt = (f: number, raio: number): [number, number] => [
    cx + raio * Math.cos(Math.PI * (1 - f)),
    cy - raio * Math.sin(Math.PI * (1 - f)),
  ];
  const rm = r - ESPESSURA / 2;
  const arco = (f0: number, f1: number) => {
    const [x0, y0] = pt(f0, rm);
    const [x1, y1] = pt(f1, rm);
    return `M${x0.toFixed(2)},${y0.toFixed(2)} A${rm},${rm} 0 0 1 ${x1.toFixed(2)},${y1.toFixed(2)}`;
  };
  const fv = fr(ponteiro);
  const ang = Math.PI * (1 - fv);
  const ponta = r + 2;
  const lado = 4.4;
  const px = (d: number, a: number) => (cx + d * Math.cos(a)).toFixed(2);
  const py = (d: number, a: number) => (cy - d * Math.sin(a)).toFixed(2);
  const agulha =
    `M${px(ponta, ang)},${py(ponta, ang)} L${px(lado, ang - Math.PI / 2)},${py(lado, ang - Math.PI / 2)} ` +
    `L${px(lado, ang + Math.PI / 2)},${py(lado, ang + Math.PI / 2)} Z`;
  const fmt = (v: number) => formatarRotulo(v, g.unidade, g.unidade === 'pct' ? 1 : 0);
  const fm = fr(g.meta);
  const [m0x, m0y] = pt(fm, r - ESPESSURA - 2);
  const [m1x, m1y] = pt(fm, r + 5);
  const classe = classeDoStatus(status);
  const aria =
    `Acelerador: ${fmt(ponteiro)}${status ? `, ${STATUS[status].rotulo.toLowerCase()}` : ''}; faixas ` +
    g.faixas
      .map((f) => `${STATUS[f.status].rotulo.toLowerCase()} de ${fmt(f.de)} a ${fmt(f.ate)}`)
      .join(', ') +
    `; ${rotuloMeta} ${fmt(g.meta)}`;

  return (
    <svg width={w} height={H} viewBox={`0 0 ${w} ${H}`} role="img" aria-label={aria}>
      {g.faixas.map((f, i) => {
        const f0 = fr(f.de) + (i ? VAO : 0);
        const f1 = fr(f.ate) - (i < g.faixas.length - 1 ? VAO : 0);
        const aqui = fv >= fr(f.de) - 1e-9 && fv <= fr(f.ate) + 1e-9;
        return (
          <path
            key={`${f.de}-${f.ate}`}
            className={`vgx-ac-f ${STATUS[f.status].classe}${aqui ? ' aqui' : ''}`}
            d={arco(f0, Math.max(f0 + 0.002, f1))}
            strokeWidth={ESPESSURA}
          />
        );
      })}
      <line className="vgx-ac-meta" x1={m0x} y1={m0y} x2={m1x} y2={m1y} />
      <path className="vgx-ac-ag" d={agulha} />
      <circle className={`vgx-ac-hub ${classe}`} cx={cx} cy={cy} r={7.5} />
      <text className="vgx-ac-lim" x={cx - rm} y={cy + 15} textAnchor="middle">
        {fmt(g.min)}
      </text>
      <text className="vgx-ac-lim" x={cx + rm} y={cy + 15} textAnchor="middle">
        {fmt(g.max)}
      </text>
      {status && (
        <text className={`vgx-ac-st ${classe}`} x={cx} y={cy + 25} textAnchor="middle">
          {STATUS[status].rotulo}
        </text>
      )}
    </svg>
  );
}
