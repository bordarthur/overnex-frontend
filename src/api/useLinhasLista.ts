import { keepPreviousData, useQuery } from '@tanstack/react-query';
import type { PedidoPaginaLista, TelaPainel } from '../contracts/painel';
import { ApiErro, chaveDosFiltros, tentarDeNovo, useApiClient, type FiltrosPainel } from './client';

// Dado nominal (os clientes da carteira, com a API respondendo no-store): pouco tempo na memória, como
// os nomes do "Mostrar nomes". Sair do sistema apaga o cache inteiro, como sempre.
const GUARDAR_MS = 60_000;

/** O 422 do filtro com valor fora das opções (a carteira mudou entre a tela e a página). */
export const FILTRO_INVALIDO = 'Filtro inválido.';

/**
 * Uma página de uma lista `paginada`, com a empresa, a tela e os filtros da consulta do painel. Da tela, só `mes` e `unidades` vão (as outras chaves não mudam a
 * lista). Cada empresa, tela, cartão e combinação do pedido é uma consulta. Ao trocar de página ou de
 * filtro, as linhas anteriores ficam na tela até as novas chegarem.
 */
export function useLinhasLista(
  consulta: { cliente: string; tela: TelaPainel; filtros: FiltrosPainel } | null,
  cartao: string,
  pedido: PedidoPaginaLista,
  pedir: boolean,
  /** a API respondeu 422 "Filtro inválido." (a opção sumiu das da lista): quem chama limpa os filtros */
  aoFiltroInvalido?: () => void,
) {
  const api = useApiClient();
  const { mes, unidades } = consulta?.filtros ?? {};
  return useQuery({
    queryKey: [
      'linhas',
      consulta?.cliente ?? null,
      consulta?.tela ?? null,
      cartao,
      mes ?? null,
      unidades ?? null,
      pedido.pagina,
      pedido.busca ?? '',
      pedido.ordem ?? null,
      pedido.direcao ?? null,
      chaveDosFiltros(pedido.filtros ?? {}),
    ],
    queryFn: async ({ signal }) => {
      try {
        return await api.obterLinhas(
          consulta!.cliente,
          consulta!.tela,
          cartao,
          pedido,
          { mes, unidades },
          { signal },
        );
      } catch (erro) {
        if (erro instanceof ApiErro && erro.status === 422 && erro.message === FILTRO_INVALIDO)
          aoFiltroInvalido?.();
        throw erro;
      }
    },
    enabled: pedir && consulta != null,
    staleTime: 0,
    gcTime: GUARDAR_MS,
    // o 422 (filtro inválido, coluna sem ordem) não muda tentando de novo
    retry: (falhas, erro) =>
      !(erro instanceof ApiErro && erro.status === 422) && tentarDeNovo()(falhas, erro),
    placeholderData: keepPreviousData,
  });
}
