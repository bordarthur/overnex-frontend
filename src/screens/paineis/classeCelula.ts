import type { Celula } from '../../contracts/painel';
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

/** Classes do farol, do tom e do negrito de uma célula (tabela e lista com detalhe). */
export function classeCelula(c: Celula): string {
  const classes: string[] = [];
  if (c.fundo) classes.push(`cf-${STATUS[c.fundo].classe}`);
  if (c.tom) classes.push(c.tom === 'apagado' ? 'muted' : `t-${STATUS[c.tom].classe}`);
  if (c.negrito) classes.push('forte');
  return classes.join(' ');
}
