import {
  createContext,
  useContext,
  useMemo,
  useRef,
  useState,
  type HTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
} from 'react';

/**
 * A caixa explicativa aberta na tela (manual 5.7): só uma por vez. Cada lugar que abre uma caixa (cartão
 * pequeno, item da linha de números, título de cartão grande) tem um `id` (de `useId`); abrir outra fecha
 * a anterior, e fechar com Esc ou × devolve o foco a quem a abriu.
 */
export interface Caixas {
  // id de quem está com a caixa aberta
  aberta: string | null;
  // abre a caixa de `id` (ou fecha, se já é a aberta); `alvo` recebe o foco de volta ao fechar
  alternar: (id: string, alvo: HTMLElement | null) => void;
  // fecha a caixa aberta; com `devolverFoco`, o foco volta a quem a abriu
  fechar: (devolverFoco: boolean) => void;
}

export const CaixasContext = createContext<Caixas | null>(null);

/** O estado das caixas de uma tela (o de `CaixasExplicativas`, ou o de um componente solto). */
export function useEstadoCaixas(): Caixas {
  const [aberta, setAberta] = useState<string | null>(null);
  const alvo = useRef<HTMLElement | null>(null);
  return useMemo(
    () => ({
      aberta,
      alternar: (id, el) => {
        if (aberta === id) {
          setAberta(null);
          return;
        }
        alvo.current = el;
        setAberta(id);
      },
      fechar: (devolverFoco) => {
        setAberta(null);
        const el = alvo.current;
        if (devolverFoco && el?.isConnected) el.focus({ preventScroll: true });
      },
    }),
    [aberta],
  );
}

/**
 * As caixas da tela. Fora de `CaixasExplicativas` (um componente testado sozinho), cada componente
 * guarda a sua: continua uma por vez dentro dele.
 */
export function useCaixas(): Caixas {
  const local = useEstadoCaixas();
  return useContext(CaixasContext) ?? local;
}

/** Cliques nestes elementos, dentro de quem abre a caixa, não abrem a caixa (o "i", as chaves, links). */
const INTERATIVOS = 'a, button, input, select, textarea, label, .seg, .tseg';

/** O clique veio de um controle dentro de `atual` (e não do próprio `atual`)? */
export function cliqueEmControle(e: MouseEvent<HTMLElement>): boolean {
  const alvo = e.target as Element;
  const controle = alvo.closest(INTERATIVOS);
  return controle != null && controle !== e.currentTarget && e.currentTarget.contains(controle);
}

/**
 * A caixa só abre com algum texto de explicação (decisão de 09/12/2026): sem ele, quem abriria a caixa
 * não é clicável. O gráfico, a regra e o "Ver painel →" sozinhos não bastam.
 */
export const temTexto = (textos: (string | null | undefined)[]) => textos.some((t) => t?.trim());

/** Id da caixa de quem tem o id `id` (para `aria-controls`). */
export const idDaCaixa = (id: string) => `${id}-caixa`;

/**
 * Atributos de quem abre uma caixa (manual 5.7): botão de teclado (Enter e espaço), `aria-expanded` e as
 * classes `vgx-click` e, aberta, `vgx-on`. Junte `className` com a classe do elemento.
 */
export function propsClicavel(
  caixas: Caixas,
  id: string,
): HTMLAttributes<HTMLElement> & { className: string } {
  const aberta = caixas.aberta === id;
  return {
    role: 'button',
    tabIndex: 0,
    'aria-expanded': aberta,
    'aria-controls': aberta ? idDaCaixa(id) : undefined,
    className: aberta ? 'vgx-click vgx-on' : 'vgx-click',
    onClick: (e: MouseEvent<HTMLElement>) => {
      if (cliqueEmControle(e)) return;
      caixas.alternar(id, e.currentTarget);
    },
    onKeyDown: (e: KeyboardEvent<HTMLElement>) => {
      if (e.target !== e.currentTarget || (e.key !== 'Enter' && e.key !== ' ')) return;
      e.preventDefault();
      caixas.alternar(id, e.currentTarget);
    },
  };
}
