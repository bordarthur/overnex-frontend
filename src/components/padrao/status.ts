import type { Status, Valor } from '../../contracts/visaoGeral';
import { formatarDelta } from '../../format';
import { STATUS } from '../../theme/status';

/** Classe do status no padrão (ok, warn, crit) ou `neu` sem status: filete, último ponto, barras. */
export const classeDoStatus = (status?: Status | null) => (status ? STATUS[status].classe : 'neu');

/**
 * Seta do desvio pelo sinal que veio (manual 5.2): ▲ para cima, ▼ para baixo, nada no zero ou no texto
 * sem sinal ("na meta"). A cor é de `deltaRuim`, não da seta.
 */
export function setaDoDelta(delta: Valor | string): string {
  const v =
    typeof delta === 'string' ? (delta.startsWith('+') ? 1 : /^[-−]/.test(delta) ? -1 : 0) : delta.valor;
  return v > 0 ? '▲ ' : v < 0 ? '▼ ' : '';
}

/** O texto do desvio: em texto, como veio; em número, com sinal ("na média" no zero). */
export const textoDoDelta = (delta: Valor | string) =>
  typeof delta === 'string' ? delta : formatarDelta(delta);
