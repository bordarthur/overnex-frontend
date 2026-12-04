import { useEffect, useRef } from 'react';

const FOCAVEIS = 'button, input, select, textarea, a[href], [tabindex]:not([tabindex="-1"])';

/**
 * Prende o Tab dentro de `caixa` (gaveta, aviso): do último item volta ao primeiro, com Shift do
 * primeiro vai ao último, e de fora entra pelo primeiro. Chame no keydown; outras teclas passam.
 */
export function prenderTab(
  e: { key: string; shiftKey: boolean; preventDefault: () => void },
  caixa: HTMLElement | null,
) {
  if (e.key !== 'Tab' || !caixa) return;
  const itens = Array.from(caixa.querySelectorAll<HTMLElement>(FOCAVEIS)).filter(
    (el) => !el.matches(':disabled'),
  );
  const primeiro = itens[0];
  const ultimo = itens[itens.length - 1];
  if (!primeiro || !ultimo) return;
  const dentro = caixa.contains(document.activeElement);
  if (!dentro || (e.shiftKey && document.activeElement === primeiro)) {
    e.preventDefault();
    (e.shiftKey ? ultimo : primeiro).focus();
  } else if (!e.shiftKey && document.activeElement === ultimo) {
    e.preventDefault();
    primeiro.focus();
  }
}

/**
 * Fecha o que abre preso a um botão (o menu de um filtro, a explicação de um cartão): com o clique fora
 * dele e do botão, com a rolagem da página (menos a que o próprio clique causa logo ao abrir) e ao
 * redimensionar. `dentro` diz o que não conta como fora.
 */
export function useFecharFora(
  aberto: boolean,
  dentro: () => (Node | null | undefined)[],
  fechar: () => void,
) {
  // os mais recentes, sem refazer os listeners a cada render
  const atual = useRef({ dentro, fechar });
  useEffect(() => {
    atual.current = { dentro, fechar };
  });

  useEffect(() => {
    if (!aberto) return;
    const abertoEm = performance.now();
    const fora = (e: PointerEvent) => {
      const alvo = e.target as Node;
      if (!atual.current.dentro().some((no) => no?.contains(alvo))) atual.current.fechar();
    };
    const rolou = () => {
      if (performance.now() - abertoEm > 250) atual.current.fechar();
    };
    const redimensionou = () => atual.current.fechar();
    document.addEventListener('pointerdown', fora);
    window.addEventListener('scroll', rolou, { passive: true });
    window.addEventListener('resize', redimensionou);
    return () => {
      document.removeEventListener('pointerdown', fora);
      window.removeEventListener('scroll', rolou);
      window.removeEventListener('resize', redimensionou);
    };
  }, [aberto]);
}
