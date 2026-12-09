import { ehClaro, tresMaiores, trechosDe, type Tom } from './tons';

interface PropsBarra {
  pcts: number[];
  x0: number;
  largura: number;
  y: number;
  alto: number;
  tons: Tom[];
  aria: string;
}

/** Uma barra da composição (0 a 100%) com o número dentro das três maiores partes, onde cabe (34 px). */
export function BarraComposta({ pcts, x0, largura, y, alto, tons, aria }: PropsBarra) {
  const tr = trechosDe(pcts, x0, largura);
  const rot = tresMaiores(pcts);
  return (
    <g role="img" aria-label={aria}>
      {tr.map((t, i) => (
        <rect
          key={i}
          className={`cl-seg ${tons[i]}`}
          x={t.de}
          y={y}
          width={Math.max(0, t.ate - t.de)}
          height={alto}
        />
      ))}
      {tr.map(
        (t, i) =>
          rot.has(i) &&
          t.ate - t.de >= 34 && (
            <text
              key={`t${i}`}
              className={`cl-in${ehClaro(tons[i]!) ? ' escuro' : ''}${i === 0 && tons[0] === 'k0' ? ' forte' : ''}`}
              x={(t.de + t.ate) / 2}
              y={y + alto / 2 + 4.5}
              textAnchor="middle"
            >
              {t.p}%
            </text>
          ),
      )}
    </g>
  );
}

/** Faixa (trapézio) que liga um trecho de cima a um de baixo; `leque`: até os quadros, mais clara. */
export function Faixa({
  a,
  b,
  y0,
  y1,
  tom,
  leque = false,
}: {
  a: { de: number; ate: number };
  b: { de: number; ate: number };
  y0: number;
  y1: number;
  tom: Tom;
  leque?: boolean;
}) {
  const f = (v: number) => v.toFixed(1);
  return (
    <path
      className={`cl-fx${leque ? ' leque' : ''} ${tom}`}
      d={`M${f(a.de)},${y0} L${f(a.ate)},${y0} L${f(b.ate)},${y1} L${f(b.de)},${y1} Z`}
    />
  );
}
