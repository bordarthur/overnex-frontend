import { keepPreviousData, queryOptions, useQuery } from '@tanstack/react-query';
import {
  GUARDAR_TELAS_MS,
  tentarDeNovo,
  useApiClient,
  VALIDADE_TELAS_MS,
  type ApiClient,
  type FiltrosVisaoGeral,
} from './client';
import { useClienteSlug } from './useClienteSlug';

/** Começo da query key de toda Visão geral (qualquer empresa, mês e unidades). */
export const CHAVE_VISAO_GERAL = 'visao-geral';

/**
 * Consulta da Visão geral. A tela e os pedidos adiantados (adiantar.ts) usam estas mesmas opções,
 * para a tela aproveitar o que já chegou. Cada empresa (o slug da URL), mês e escolha de unidades é uma consulta.
 */
export function opcoesVisaoGeral(api: ApiClient, cliente: string, { mes, unidades }: FiltrosVisaoGeral = {}) {
  return queryOptions({
    queryKey: [CHAVE_VISAO_GERAL, cliente, mes ?? null, unidades ?? null],
    queryFn: ({ signal }) => api.obterVisaoGeral(cliente, { mes, unidades }, { signal }),
    // o que foi adiantado conta como fresco por esse tempo
    staleTime: VALIDADE_TELAS_MS,
    gcTime: GUARDAR_TELAS_MS,
    retry: tentarDeNovo(),
  });
}

/** `pedir` false segura o pedido (a escolha de unidades da URL ainda sem a sessão para lê-la). */
export function useVisaoGeral(filtros: FiltrosVisaoGeral = {}, pedir = true) {
  const api = useApiClient();
  const cliente = useClienteSlug();
  return useQuery({
    ...opcoesVisaoGeral(api, cliente, filtros),
    enabled: pedir,
    // Ao trocar o filtro, os números anteriores ficam na tela até os novos chegarem. Ao trocar de
    // empresa, não: seriam os números de outra.
    placeholderData: (anterior, consultaAnterior) =>
      consultaAnterior?.queryKey[1] === cliente ? keepPreviousData(anterior) : undefined,
  });
}
