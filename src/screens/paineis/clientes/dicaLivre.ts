import { useState, type MouseEvent } from 'react';

/**
 * Dica por área (as barras da composição, os quadros): `achar(mx, my)` devolve o que está debaixo do
 * mouse, em coordenadas do SVG, ou null. Ponha `eventos` no `<svg>`.
 */
export function useDicaLivre<T>(achar: (mx: number, my: number) => T | null) {
  const [alvo, setAlvo] = useState<{ item: T; x: number; y: number } | null>(null);
  const eventos = {
    onMouseMove: (e: MouseEvent<SVGSVGElement>) => {
      const r = e.currentTarget.getBoundingClientRect();
      const item = achar(e.clientX - r.left, e.clientY - r.top);
      setAlvo(item == null ? null : { item, x: e.clientX, y: e.clientY });
    },
    onMouseLeave: () => setAlvo(null),
  };
  return { alvo, eventos };
}
