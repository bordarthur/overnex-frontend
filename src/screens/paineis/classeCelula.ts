import type { Celula } from '../../contracts/painel';
import type { Status } from '../../contracts/visaoGeral';
import { STATUS } from '../../theme/status';

const ALINHAR = { esquerda: 'l', direita: '', centro: 'c' } as const;

/** O que a coluna diz sobre o próprio desenho, em qualquer das tabelas dos painéis. */
export interface ColunaDesenho {
  alinhar?: keyof typeof ALINHAR | null;
  ocultarNoCelular?: boolean;
  /** só a lista: false esconde o texto de baixo da célula no celular */
  subNoCelular?: boolean | null;
}

/**
 * Classes da coluna `i` (cabeçalho e células): a primeira à esquerda e as outras, números, à direita, ou
 * o que a API pedir; a coluna que some no celular. undefined: nenhuma classe.
 */
export function classeColuna(c: ColunaDesenho | undefined, i: number): string | undefined {
  return (
    [
      ALINHAR[c?.alinhar ?? (i === 0 ? 'esquerda' : 'direita')],
      c?.ocultarNoCelular ? 'so-largo' : '',
      c?.subNoCelular === false ? 'lst-sub-largo' : '',
    ]
      .filter(Boolean)
      .join(' ') || undefined
  );
}

/** O tom é de um desvio (▲ ▼ ou com sinal): esse leva a cor, porque explica o número (manual M3.8, regra 1). */
const ehDesvio = (c: Celula) => Boolean(c.seta || c.comSinal);

/**
 * Classes do farol, do tom e do negrito de uma célula (tabela e lista com detalhe). Manual M3.8: o status
 * não pinta o número nem o fundo. Em `matriz` (calor, tendência, semana a semana), o fundo vira a pílula
 * clara da tabela de safra (5.18), em que a cor é o próprio dado; fora dela, o farol vai no sinal
 * (`sinalDaCelula`) e o número fica em tinta, com o desvio ainda colorido.
 */
export function classeCelula(c: Celula, matriz = false): string {
  const classes: string[] = [];
  if (c.fundo) classes.push(matriz ? `cf-${STATUS[c.fundo].classe}` : 'forte');
  if (c.tom === 'apagado') classes.push('muted');
  else if (c.tom && ehDesvio(c)) classes.push(`t-${STATUS[c.tom].classe}`);
  if (c.negrito) classes.push('forte');
  return classes.join(' ');
}

/** O status que vira o sinal de 10 px antes do número da célula; null: sem sinal. */
export function sinalDaCelula(c: Celula, matriz = false): Status | null {
  if (c.fundo && !matriz) return c.fundo;
  if (c.tom && c.tom !== 'apagado' && !ehDesvio(c)) return c.tom;
  return null;
}
