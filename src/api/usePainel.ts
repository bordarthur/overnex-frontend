import { keepPreviousData, queryOptions, useQuery } from '@tanstack/react-query';
import type { TelaPainel } from '../contracts/painel';
import {
  chaveDosFiltros,
  GUARDAR_TELAS_MS,
  tentarDeNovo,
  useApiClient,
  VALIDADE_TELAS_MS,
  type ApiClient,
  type FiltrosPainel,
} from './client';
import { useClienteSlug } from './useClienteSlug';

/** Começo da query key de todo painel por cartões: `['painel', cliente, tela, filtros]`. */
export const CHAVE_PAINEL = 'painel';

/**
 * Consulta de um painel por cartões. Cada empresa e cada combinação de filtros é uma consulta.
 */
export function opcoesPainel(api: ApiClient, cliente: string, tela: TelaPainel, filtros: FiltrosPainel = {}) {
  return queryOptions({
    queryKey: [CHAVE_PAINEL, cliente, tela, chaveDosFiltros(filtros)],
    queryFn: ({ signal }) => api.obterPainel(cliente, tela, filtros, { signal }),
    staleTime: VALIDADE_TELAS_MS,
    gcTime: GUARDAR_TELAS_MS,
    retry: tentarDeNovo(),
  });
}

/** `pedir` false segura o pedido (a escolha de unidades da URL ainda sem a sessão para lê-la). */
export function usePainel(tela: TelaPainel, filtros: FiltrosPainel = {}, pedir = true) {
  const api = useApiClient();
  const cliente = useClienteSlug();
  return useQuery({
    ...opcoesPainel(api, cliente, tela, filtros),
    enabled: pedir,
    // Ao trocar o filtro, os números anteriores ficam na tela até os novos chegarem; ao trocar
    // de tela ou de empresa, não (seriam os números de outro painel ou de outra empresa).
    placeholderData: (anterior, consultaAnterior) =>
      consultaAnterior?.queryKey[1] === cliente && consultaAnterior.queryKey[2] === tela
        ? keepPreviousData(anterior)
        : undefined,
  });
}
