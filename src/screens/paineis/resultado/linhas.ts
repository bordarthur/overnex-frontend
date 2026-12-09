import type { Cartao } from '../../../contracts/painel';

/** Uma linha do Resultado: um cartão na largura toda, ou dois lado a lado. */
export type LinhaResultado = { par: false; cartao: Cartao } | { par: true; cartoes: [Cartao, Cartao] };

/**
 * Arruma os cartões na ordem da API: dois seguidos que juntos somam 12 colunas ficam lado a lado (o par
 * do mockup, em metades iguais); os outros, cada um na sua linha.
 */
export function linhasDoResultado(cartoes: Cartao[]): LinhaResultado[] {
  const linhas: LinhaResultado[] = [];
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
