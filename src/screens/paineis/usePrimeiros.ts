import { useState } from 'react';

/** "Ver todos os 33": o botão que abre a lista cortada (manual M3.8, 5.15 e 5.20). */
export const textoMais = (total: number) => `Ver todos os ${total.toLocaleString('pt-BR')}`;

/** "Ver só os 10 primeiros": o que volta aos primeiros. */
export const textoMenos = (primeiros: number) => `Ver só os ${primeiros} primeiros`;

/**
 * Mostra só os `limite` primeiros itens, na ordem em que vieram (a da API, ou a que a pessoa escolheu no
 * cabeçalho), com o botão que abre o resto (VerMais.tsx). Sem `limite`, ou com itens até o limite,
 * mostra tudo e não tem botão. Cortar o que veio não é calcular: a escala dos gráficos continua a de
 * todos os itens, para as barras não mudarem ao abrir.
 */
export function usePrimeiros<T>(itens: T[], limite: number | null | undefined) {
  const [todos, setTodos] = useState(false);
  const corta = limite != null && limite > 0 && itens.length > limite;
  return {
    visiveis: corta && !todos ? itens.slice(0, limite) : itens,
    // quantos ficam de fora com a lista fechada; 0: sem botão
    escondidos: corta ? itens.length - limite : 0,
    total: itens.length,
    todos,
    alternar: () => setTodos((t) => !t),
  };
}
