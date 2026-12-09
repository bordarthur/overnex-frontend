import type { Cartao } from '../../../contracts/painel';

/** Uma linha da tela: um cartão sozinho ou um par lado a lado. */
export type LinhaEquipe = { par: false; cartao: Cartao } | { par: true; cartoes: [Cartao, Cartao] };

/**
 * Junta em par dois cartões seguidos cujas larguras somam 12 (o Ranking com 8 e a Rampa com 4: 2 para 1);
 * os outros ficam na largura toda. A ordem e as larguras vêm da API.
 */
export function linhasDaTela(cartoes: Cartao[]): LinhaEquipe[] {
  const linhas: LinhaEquipe[] = [];
  for (let i = 0; i < cartoes.length; i++) {
    const a = cartoes[i]!;
    const b = cartoes[i + 1];
    if (b && a.largura < 12 && a.largura + b.largura === 12) {
      linhas.push({ par: true, cartoes: [a, b] });
      i++;
    } else linhas.push({ par: false, cartao: a });
  }
  return linhas;
}
