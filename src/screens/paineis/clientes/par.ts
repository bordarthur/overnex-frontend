// Os dois cartões de meia largura de Clientes (Movimento por dia da semana e Faturamento por faixa de
// ticket) ficam lado a lado com a mesma altura de gráfico: a mesma regra nos dois, para a base alinhar.

/** Abaixo desta largura de gráfico, os quadros das faixas vão para 2 × 2 e os dois gráficos crescem. */
export const LARGO_PAR = 484;

/** Altura dos gráficos do par, pela largura. */
export const altoDoPar = (w: number) => (w >= LARGO_PAR ? 312 : 392);
