interface PropsGradeY {
  ticks: number[];
  /** o valor na altura do desenho */
  y: (v: number) => number;
  /** onde as linhas começam e terminam; os rótulos ficam à esquerda de x1 */
  x1: number;
  x2: number;
  rotulo: (t: number) => string;
  /** o tick 0 vira a linha do zero (gráficos com negativos) */
  zero?: boolean;
}

/** As linhas de grade horizontais e os rótulos do eixo de valores. */
export function GradeY({ ticks, y, x1, x2, rotulo, zero = false }: PropsGradeY) {
  return (
    <>
      {ticks.map((t) => (
        <g key={t}>
          <line className={zero && t === 0 ? 'ref zero' : 'gl'} x1={x1} x2={x2} y1={y(t)} y2={y(t)} />
          <text className="ax" x={x1 - 8} y={y(t) + 4} textAnchor="end">
            {rotulo(t)}
          </text>
        </g>
      ))}
    </>
  );
}
