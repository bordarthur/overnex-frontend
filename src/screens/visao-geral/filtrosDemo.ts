import type { FiltroDef } from '../../components/BarraFiltros';

// "Comparar com": vai para a API (`?comparar=`) só nos painéis com `comparar` em telas.ts (ver
// filtrosPainel.ts); na Visão geral e nos outros painéis, só o rótulo do chip muda.
// Período e unidade vêm de /api/sessao (ver filtros.ts).
export const FILTRO_COMPARAR: FiltroDef = {
  id: 'comparar',
  rotulo: 'Comparar com',
  opcoes: ['Orçado', 'Mês anterior', 'Meta comercial', 'Mesmo mês de 2025'],
  padrao: 'Orçado',
};
