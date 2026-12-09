import { useLayoutEffect, useRef, useState, type RefObject } from 'react';
import type { FaixaIdade } from '../../../contracts/receberPagar';

/** Largura e altura do elemento (ResizeObserver): o gráfico que preenche a altura do cartão. */
export function useTamanho<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [tamanho, setTamanho] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver((entradas) => {
      const r = entradas[0]?.contentRect;
      const w = Math.round(r?.width ?? 0);
      const h = Math.round(r?.height ?? 0);
      setTamanho((a) => (Math.abs(a.w - w) < 2 && Math.abs(a.h - h) < 2 ? a : { w, h }));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, tamanho] as const;
}

/** Uma faixa do leque: do pedaço da barra até o quadro dele. */
export interface FaixaLeque {
  id: string;
  tom: string;
  d: string;
}

export interface Leque {
  largura: number;
  alto: number;
  // distância do topo da caixa até a base da barra
  topo: number;
  faixas: FaixaLeque[];
  // pedaços cujo texto não cabe inteiro (fica só na dica)
  semTexto: string[];
}

/**
 * Mede na tela a barra de idade e os quadros (manual 5.16) e devolve as faixas do leque: de cada pedaço
 * com quadro sai um trapézio até o quadro. Só geometria, em pixels; refeito quando a caixa ou os
 * quadros mudam de tamanho e quando as fontes carregam.
 */
export function useLeque(
  caixa: RefObject<HTMLDivElement | null>,
  barra: RefObject<HTMLDivElement | null>,
  quadros: RefObject<HTMLDivElement | null>,
  faixas: FaixaIdade[],
): Leque | null {
  const [leque, setLeque] = useState<Leque | null>(null);
  useLayoutEffect(() => {
    const cx = caixa.current;
    const br = barra.current;
    const qd = quadros.current;
    if (!cx || !br || !qd || typeof ResizeObserver === 'undefined') return;
    let quadro = 0;
    const medir = () => {
      const m = cx.getBoundingClientRect();
      const b = br.getBoundingClientRect();
      const alto = m.bottom - b.bottom;
      const semTexto = [...br.querySelectorAll<HTMLElement>('em')]
        .filter((em) => em.scrollWidth > (em.parentElement?.clientWidth ?? 0))
        .map((em) => em.parentElement?.dataset.id ?? '');
      if (alto <= 0 || m.width === 0) {
        setLeque(semTexto.length ? { largura: 0, alto: 0, topo: 0, faixas: [], semTexto } : null);
        return;
      }
      const f = (v: number) => (v - m.left).toFixed(1);
      const lista = faixas
        .filter((x) => x.quadro && x.valor > 0)
        .flatMap((x) => {
          const a = br.querySelector(`[data-id="${x.id}"]`)?.getBoundingClientRect();
          const t = qd.querySelector(`[data-id="${x.id}"]`)?.getBoundingClientRect();
          if (!a || !t) return [];
          return [
            {
              id: x.id,
              tom: x.tom,
              d: `M${f(a.left)},0 L${f(a.right)},0 L${f(t.right)},${alto.toFixed(1)} L${f(t.left)},${alto.toFixed(1)} Z`,
            },
          ];
        });
      setLeque({ largura: m.width, alto, topo: b.bottom - m.top, faixas: lista, semTexto });
    };
    const comQuadro = typeof requestAnimationFrame !== 'undefined';
    const agendar = () => {
      if (!comQuadro) return medir();
      cancelAnimationFrame(quadro);
      quadro = requestAnimationFrame(medir);
    };
    const ro = new ResizeObserver(agendar);
    ro.observe(cx);
    ro.observe(qd);
    void document.fonts?.ready.then(agendar);
    return () => {
      if (comQuadro) cancelAnimationFrame(quadro);
      ro.disconnect();
    };
  }, [caixa, barra, quadros, faixas]);
  return leque;
}

/** Altura do ciclo em dias com três réguas; o gráfico do mês a mês ao lado usa a mesma (manual 6.11). */
export const ALTO_CICLO = 230;
