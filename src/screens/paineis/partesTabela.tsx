import type { ReactNode } from 'react';
import { CampoBusca } from '../../components/CampoBusca';
import { classeColuna, type ColunaDesenho } from './classeCelula';
import type { OrdemTabela } from './ordenarTabela';
import './partesTabela.css';

// Partes comuns às tabelas dos painéis (TabelaCartao, ListaCartao e ListaDetalhe): o cabeçalho que
// ordena e a barra de busca e filtros em cima da tabela.

interface PropsCabecalho {
  colunas: (ColunaDesenho & { rotulo: string })[];
  /** a ordem escolhida; null: a da API */
  ordem: OrdemTabela | null;
  /** a coluna `i` ordena? */
  ordena: (i: number) => boolean;
  onOrdenar: (i: number) => void;
}

/**
 * O cabeçalho da tabela. A coluna que ordena é um botão; a escolhida mostra a seta do sentido, e as
 * outras mostram a seta dupla só ao passar o mouse (ou com o foco).
 */
export function CabecalhoOrdenavel({ colunas, ordem, ordena, onOrdenar }: PropsCabecalho) {
  return (
    <thead>
      <tr>
        {colunas.map((c, i) => {
          const ativa = ordem?.coluna === i;
          return (
            <th
              key={i}
              className={classeColuna(c, i)}
              scope="col"
              aria-sort={ativa ? (ordem.crescente ? 'ascending' : 'descending') : undefined}
            >
              {ordena(i) ? (
                <button type="button" className="tbl-ordena" onClick={() => onOrdenar(i)}>
                  {c.rotulo}
                  <span className="tbl-seta" aria-hidden="true">
                    {ativa ? (ordem.crescente ? '↑' : '↓') : ''}
                  </span>
                </button>
              ) : (
                c.rotulo
              )}
            </th>
          );
        })}
      </tr>
    </thead>
  );
}

/** Uma lista suspensa de filtro: "todos" (valor '') e as opções. */
export interface ListaSuspensa {
  chave: string;
  rotulo: string;
  todos: string;
  opcoes: { valor: string; rotulo: string }[];
  valor: string;
  onMudar: (valor: string) => void;
}

interface PropsBarra {
  busca?: { rotulo: string; valor: string; onMudar: (valor: string) => void } | null;
  listas: ListaSuspensa[];
  /** o que vem depois dos filtros, à direita (a contagem, o chip do segmento) */
  children?: ReactNode;
}

/** A barra em cima da tabela: a busca, as listas suspensas de filtro e a contagem. */
export function BarraTabela({ busca, listas, children }: PropsBarra) {
  return (
    <div className="tbl-barra">
      {busca && <CampoBusca rotulo={busca.rotulo} valor={busca.valor} onMudar={busca.onMudar} />}
      {listas.map((f) => (
        <select
          key={f.chave}
          className="busca tbl-filtro"
          aria-label={f.rotulo}
          value={f.valor}
          onChange={(e) => f.onMudar(e.target.value)}
        >
          <option value="">{f.todos}</option>
          {f.opcoes.map((o) => (
            <option key={o.valor} value={o.valor}>
              {o.rotulo}
            </option>
          ))}
        </select>
      ))}
      {children}
    </div>
  );
}
