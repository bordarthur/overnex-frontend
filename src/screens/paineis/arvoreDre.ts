import { useMemo, useState } from 'react';

// Árvore de contas (DRE e fluxo de caixa): só o que abrir e o que mostrar. Status e desvios vêm
// prontos da API.

export type Nivel = 1 | 2 | 3 | 4;

/** O mínimo de uma linha da árvore: nível 0 é subtotal, sempre visível. */
export interface LinhaArvore {
  id: string;
  nivel: number;
  pai?: string;
  // esta linha ou alguma abaixo dela com desvio (só a DRE manda)
  comDesvio?: boolean;
}

/** Classe da linha: subtotal (nível 0) ou o nível da conta, aberta ou não. */
export const classeDaLinha = (l: { nivel: number; final?: boolean }, aberta: boolean) =>
  l.nivel === 0 ? `sub${l.final ? ' final' : ''}` : `n${l.nivel}${aberta ? ' open' : ''}`;

/** Linhas abertas para mostrar até o nível escolhido: as que têm filhos e ficam acima dele. */
export function abertasAteNivel(linhas: LinhaArvore[], nivel: Nivel): Set<string> {
  const comFilhos = new Set(linhas.map((l) => l.pai).filter((p): p is string => p != null));
  return new Set(
    linhas.filter((l) => l.nivel >= 1 && l.nivel < nivel && comFilhos.has(l.id)).map((l) => l.id),
  );
}

/**
 * Linhas visíveis: subtotais sempre; as outras, se todas as de cima estiverem abertas. Com
 * "Só desvios", só as que a API marcou com desvio (nelas ou abaixo delas).
 */
export function linhasVisiveis<T extends LinhaArvore>(
  linhas: T[],
  abertas: Set<string>,
  soDesvios = false,
): T[] {
  const porId = new Map(linhas.map((l) => [l.id, l]));
  const caminhoAberto = (l: T): boolean => {
    for (let pai = l.pai; pai != null; pai = porId.get(pai)?.pai) if (!abertas.has(pai)) return false;
    return true;
  };
  return linhas.filter((l) => l.nivel === 0 || (caminhoAberto(l) && (!soDesvios || l.comDesvio)));
}

/**
 * O estado da árvore na tela: o nível escolhido e as contas abertas. Trocar o nível abre tudo até
 * ele; `alternar` abre ou fecha uma conta.
 */
export function useArvore(linhas: LinhaArvore[], nivelInicial: Nivel) {
  const [nivel, setNivel] = useState<Nivel>(nivelInicial);
  const [abertas, setAbertas] = useState(() => abertasAteNivel(linhas, nivelInicial));
  const comFilhos = useMemo(() => new Set(linhas.map((l) => l.pai).filter(Boolean)), [linhas]);
  const escolherNivel = (n: Nivel) => {
    setNivel(n);
    setAbertas(abertasAteNivel(linhas, n));
  };
  const alternar = (id: string) =>
    setAbertas((atual) => {
      const nova = new Set(atual);
      if (nova.has(id)) nova.delete(id);
      else nova.add(id);
      return nova;
    });
  return { nivel, abertas, comFilhos, escolherNivel, alternar };
}
