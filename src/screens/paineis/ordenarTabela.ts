import type { Celula } from '../../contracts/painel';
import { formatarExibicao, semAcento } from '../../format';

// Ordenar e filtrar as tabelas dos painéis pelo que a API já mandou: o front não calcula nada, só
// põe as linhas em outra ordem e esconde as que não passam na busca ou no filtro.

export type ChaveOrdem = number | string;

/** A ordem escolhida no cabeçalho: a coluna e o sentido. */
export interface OrdemTabela {
  coluna: number;
  crescente: boolean;
}

// célula sem conteúdo para ordenar ("—" e "–" são o "sem valor" das tabelas: a API manda os dois)
const vazio = (texto: string) => ['', '—', '–'].includes(texto.trim());

/**
 * Se alguma célula da coluna traz o `ordem` da API, a coluna ordena só por ele. Senão, pelo número do
 * `valor` ou pelo texto.
 */
export const usaOrdemDaApi = (celulas: (Celula | undefined)[]) => celulas.some((c) => c?.ordem != null);

/** A chave de ordem da célula; undefined: a célula vai para o fim, nos dois sentidos. */
export function chaveDaCelula(c: Celula | undefined, soOrdemDaApi: boolean): ChaveOrdem | undefined {
  if (!c) return undefined;
  if (soOrdemDaApi) return c.ordem ?? undefined;
  if (c.valor == null) return undefined;
  if (typeof c.valor === 'string') return vazio(c.valor) ? undefined : c.valor;
  return c.valor.valor;
}

/**
 * A coluna ordena? Precisa de pelo menos duas células com chave. Sem o `ordem` da API, não ordena:
 * - a pílula sem número (o farol, a "Chance"): em ordem alfabética, "Alta, Baixa, Média" não diria nada;
 * - números de unidades diferentes (R$, %, t numa coluna de um indicador por linha): não se comparam.
 */
export function colunaOrdena(celulas: (Celula | undefined)[]): boolean {
  const daApi = usaOrdemDaApi(celulas);
  if (!daApi) {
    if (celulas.some((c) => c?.pill != null && (c.valor == null || typeof c.valor === 'string')))
      return false;
    const unidades = new Set(
      celulas.flatMap((c) =>
        c?.valor != null && typeof c.valor === 'object' ? [`${c.valor.unidade}|${c.valor.sufixo ?? ''}`] : [],
      ),
    );
    if (unidades.size > 1) return false;
  }
  return celulas.filter((c) => chaveDaCelula(c, daApi) !== undefined).length >= 2;
}

// Criado uma vez: o localeCompare com opções monta um comparador a cada chamada, e a ordenação chama
// milhares de vezes numa tabela grande.
const textos = new Intl.Collator('pt-BR', { numeric: true, sensitivity: 'base' });

function comparar(x: ChaveOrdem, y: ChaveOrdem): number {
  if (typeof x === 'number' && typeof y === 'number') return x - y;
  // número antes de texto; textos em ordem alfabética, com "Loja 2" antes de "Loja 10"
  if (typeof x === 'number') return -1;
  if (typeof y === 'number') return 1;
  return textos.compare(x, y);
}

/**
 * Os itens na ordem da coluna; quem não tem chave vai para o fim, e o empate fica na ordem da API.
 * `celula` diz qual célula do item fica na coluna.
 */
export function ordenarPor<T>(itens: T[], celula: (item: T) => Celula | undefined, crescente: boolean): T[] {
  const daApi = usaOrdemDaApi(itens.map(celula));
  return itens
    .map((item, i) => ({ item, i, chave: chaveDaCelula(celula(item), daApi) }))
    .sort((a, b) => {
      if (a.chave === undefined || b.chave === undefined)
        return a.chave === undefined ? (b.chave === undefined ? a.i - b.i : 1) : -1;
      return (crescente ? 1 : -1) * comparar(a.chave, b.chave) || a.i - b.i;
    })
    .map((v) => v.item);
}

/** O sentido do primeiro clique: texto em ordem alfabética; número do maior para o menor. */
export function primeiroSentido(celulas: (Celula | undefined)[]): boolean {
  const daApi = usaOrdemDaApi(celulas);
  const primeira = celulas.map((c) => chaveDaCelula(c, daApi)).find((k) => k !== undefined);
  return typeof primeira === 'string';
}

/** O clique no cabeçalho: na mesma coluna, inverte; noutra, começa pelo primeiro sentido dela. */
export const proximaOrdem = (
  atual: OrdemTabela | null,
  coluna: number,
  celulas: (Celula | undefined)[],
): OrdemTabela =>
  atual?.coluna === coluna
    ? { coluna, crescente: !atual.crescente }
    : { coluna, crescente: primeiroSentido(celulas) };

/** O texto que a célula mostra, para o filtro de lista suspensa: o valor ou o rótulo da pílula. */
export function textoDaCelula(c: Celula | undefined): string {
  if (!c) return '';
  if (c.valor != null) return formatarExibicao(c.valor);
  if (c.pill != null && typeof c.pill === 'object') return c.pill.rotulo;
  return '';
}

/** Tudo o que a linha mostra em texto, sem acento e em minúsculas, para a busca. */
export function textoDaLinha(celulas: Celula[]): string {
  return semAcento(
    celulas
      .flatMap((c) => [textoDaCelula(c), c.sub, c.etiqueta, c.marca, c.quadrante?.rotulo])
      .filter(Boolean)
      .join(' '),
  );
}

/**
 * As opções do filtro de uma coluna: os textos diferentes dela, na ordem do primeiro clique da
 * coluna (a "Chance" pela ordem da API: Alta, Média, Baixa; o vendedor em ordem alfabética).
 */
export function opcoesDaColuna(celulas: (Celula | undefined)[]): string[] {
  const ordenadas = ordenarPor(celulas, (c) => c, primeiroSentido(celulas));
  return [...new Set(ordenadas.map(textoDaCelula).filter((t) => !vazio(t)))];
}
