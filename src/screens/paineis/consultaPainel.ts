import { createContext, useContext } from 'react';
import type { FiltrosPainel } from '../../api/client';
import type { EstiloSegmento, FiltroPainel, OpcaoFiltro, TelaPainel } from '../../contracts/painel';

/**
 * A empresa (o slug da URL), a tela e os filtros da consulta do painel, para o cartão que pede algo
 * à parte com os mesmos filtros (a tabela de nomes do "Mostrar nomes") ou que grava algo (as provisões).
 */
export const ConsultaPainelContext = createContext<{
  cliente: string;
  tela: TelaPainel;
  filtros: FiltrosPainel;
} | null>(null);

export const useConsultaPainel = () => useContext(ConsultaPainelContext);

/** Filtro da tela que aparece como chave no cabeçalho de um cartão (`cartao` em FiltroPainel). */
export interface ChaveDoCartao {
  // id do filtro
  id: string;
  rotulo: string;
  opcoes: OpcaoFiltro[];
  // o seletor com busca no lugar dos botões (muitas opções)
  seletor?: FiltroPainel['seletor'];
  // id da opção escolhida
  valor: string;
  onMudar: (id: string) => void;
}

/** As chaves dos cartões, por id do cartão, na ordem dos filtros (um cartão pode ter mais de uma). */
export const ChavesCartaoContext = createContext<Record<string, ChaveDoCartao[]>>({});

const SEM_CHAVES: ChaveDoCartao[] = [];

export const useChavesDoCartao = (cartao: string): ChaveDoCartao[] =>
  useContext(ChavesCartaoContext)[cartao] ?? SEM_CHAVES;

/**
 * Troca um filtro da barra a partir de um cartão, pelo `id` do filtro e o `id` da opção (o "O que
 * fazer em cada quadrante" troca a Classe BCG). `null` volta à opção padrão; opção que o filtro não
 * tem é ignorada.
 */
export const MudarFiltroContext = createContext<(filtro: string, opcao: string | null) => void>(() => {});

export const useMudarFiltro = () => useContext(MudarFiltroContext);

/** O segmento escolhido num cartão `rfv` (o nome e a cor vão no chip das listas filtradas). */
export interface SegmentoEscolhido {
  id: string;
  nome: string;
  estilo: EstiloSegmento;
}

/**
 * A escolha de segmento de cada Matriz RFV da tela, pelo id do cartão (o nome e a cor saem do cartão
 * `rfv`). A matriz e as listas ligadas a ela (`segmento.cartao`) se redesenham juntas; numa lista
 * `paginada`, o segmento é o filtro `segmento` da barra e vai para a API.
 */
export const SegmentosContext = createContext<{
  escolhidos: Record<string, SegmentoEscolhido | null>;
  // pelo id do segmento; null tira a escolha
  escolher: (cartao: string, segmento: string | null) => void;
}>({ escolhidos: {}, escolher: () => {} });

export function useSegmento(cartao: string | undefined) {
  const { escolhidos, escolher } = useContext(SegmentosContext);
  return {
    escolhido: cartao ? (escolhidos[cartao] ?? null) : null,
    escolher: (segmento: string | null) => cartao && escolher(cartao, segmento),
  };
}
