import { lazy } from 'react';

// As telas da empresa (Visão geral e painéis por cartões), com os gráficos e as tabelas, ficam num
// arquivo à parte: o login e a entrada desenham sem esperar por elas. O App as pede logo que abre
// (adiantarTelas), em segundo plano, para estarem prontas quando a pessoa chegar a uma delas.
const carregarVisaoGeral = () => import('../screens/visao-geral/VisaoGeralTela');
const carregarPainel = () => import('../screens/paineis/PainelTela');

export const VisaoGeralTela = lazy(() => carregarVisaoGeral().then((m) => ({ default: m.VisaoGeralTela })));
export const PainelTela = lazy(() => carregarPainel().then((m) => ({ default: m.PainelTela })));

/** Pede os arquivos das telas em segundo plano (o navegador guarda; pedir de novo não baixa outra vez). */
export function adiantarTelas() {
  void carregarVisaoGeral();
  void carregarPainel();
}
