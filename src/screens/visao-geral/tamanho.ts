import { useLayoutEffect, useRef, useState } from 'react';

/**
 * Largura e altura do elemento (ResizeObserver), para os gráficos que desenham pela caixa: o acumulado do
 * andamento ocupa a altura da coluna da direita, e as Compras em 6 meses descem até a base da sugestão.
 * Sem altura medida (jsdom), usa `alturaPadrao`.
 */
export function useTamanho<T extends HTMLElement>(alturaPadrao: number) {
  const ref = useRef<T>(null);
  const [tamanho, setTamanho] = useState<[number, number]>([0, 0]);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver((entradas) => {
      const r = entradas[0]?.contentRect;
      const w = Math.round(r?.width ?? 0);
      const h = Math.round(r?.height || alturaPadrao);
      setTamanho((atual) => (Math.abs(atual[0] - w) < 2 && Math.abs(atual[1] - h) < 2 ? atual : [w, h]));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [alturaPadrao]);

  return [ref, tamanho[0], tamanho[1]] as const;
}
