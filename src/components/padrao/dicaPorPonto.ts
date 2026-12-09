import { useState, type MouseEvent } from 'react';

/** O ponto mais perto do mouse e onde o mouse está, para a dica e a linha guia. */
export interface PontoDaDica {
  indice: number;
  x: number;
  y: number;
}

/**
 * Dica pelo ponto mais perto do mouse, na horizontal: `xs` são as posições (px, no SVG) de cada ponto.
 * Ponha `eventos` no `<svg>`; com `ponto`, desenhe a linha guia em `xs[ponto.indice]` e a `Dica`.
 */
export function useDicaPorPonto(xs: number[]) {
  const [ponto, setPonto] = useState<PontoDaDica | null>(null);
  const eventos = {
    onMouseMove: (e: MouseEvent<SVGSVGElement>) => {
      const mx = e.clientX - e.currentTarget.getBoundingClientRect().left;
      let k = 0;
      for (let i = 1; i < xs.length; i++) if (Math.abs(xs[i]! - mx) < Math.abs(xs[k]! - mx)) k = i;
      setPonto({ indice: k, x: e.clientX, y: e.clientY });
    },
    onMouseLeave: () => setPonto(null),
  };
  return { ponto, eventos };
}
