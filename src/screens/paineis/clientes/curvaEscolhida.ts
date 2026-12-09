import { createContext, useContext } from 'react';

/**
 * A curva escolhida na lista "Itens da curva", dividida com os quadros A, B e C da Curva ABC: clicar num
 * quadro troca a curva da lista e rola até ela. `pedido` muda a cada clique, para rolar de novo mesmo
 * quando a curva já era a escolhida. Só da tela: não vai para a API.
 */
export interface CurvaEscolhida {
  curva: string | null;
  pedido: number;
  escolher: (id: string, rolar?: boolean) => void;
}

export const CurvaEscolhidaContext = createContext<CurvaEscolhida | null>(null);

export const useCurvaEscolhida = () => useContext(CurvaEscolhidaContext);
