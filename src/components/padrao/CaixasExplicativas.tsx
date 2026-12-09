import type { ReactNode } from 'react';
import { CaixasContext, useEstadoCaixas } from './caixas';

/** Uma caixa explicativa aberta por vez em tudo o que está dentro (a tela inteira, na Moldura). */
export function CaixasExplicativas({ children }: { children: ReactNode }) {
  const caixas = useEstadoCaixas();
  return <CaixasContext.Provider value={caixas}>{children}</CaixasContext.Provider>;
}
