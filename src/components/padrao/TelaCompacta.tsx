import type { ReactNode } from 'react';
import './TelaCompacta.css';

/**
 * Topo compacto do padrão M3.8 (manual 4 e 11): título 32, pergunta 13,5, filtros a 12 px da pergunta e a
 * 8 px do primeiro bloco. No mockup é `main:has(.vd-topo)`; no app, esta classe em volta do cabeçalho,
 * dos filtros e do painel. Sem `ativa`, não muda nada (os painéis no desenho antigo).
 */
export function TelaCompacta({ ativa, children }: { ativa: boolean; children: ReactNode }) {
  return ativa ? <div className="tela-compacta">{children}</div> : <>{children}</>;
}
