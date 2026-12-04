import { useState } from 'react';
import { Faisca } from '../../charts/Faisca';
import { Linhas } from '../../charts/Linhas';
import type { CartaoListaDetalhe } from '../../contracts/painel';
import { formatarExibicao } from '../../format';
import { CaixaCartao } from './CaixaCartao';
import { ConteudoCelula } from './Celula';
import { classeCelula, classeColuna } from './classeCelula';
import { colunaOrdena, ordenarPor, proximaOrdem, type OrdemTabela } from './ordenarTabela';
import { CabecalhoOrdenavel } from './partesTabela';
import './TabelaCartao.css';
import './ListaDetalhe.css';

/**
 * Lista em que cada linha abre o próprio gráfico ao lado (produtividade por setor). O cabeçalho ordena
 * as colunas que têm o que ordenar, menos a da tendência; a linha escolhida continua a mesma.
 */
export function ListaDetalhe({ cartao }: { cartao: CartaoListaDetalhe }) {
  const { colunas } = cartao;
  const [escolhido, setEscolhido] = useState<string | null>(null);
  const [ordem, setOrdem] = useState<OrdemTabela | null>(null);
  const celulasDa = (j: number) => cartao.itens.map((it) => it.celulas[j]);
  const itens = ordem
    ? ordenarPor(cartao.itens, (it) => it.celulas[ordem.coluna], ordem.crescente)
    : cartao.itens;
  // sem escolha, o primeiro da API (não muda ao ordenar)
  const atual = cartao.itens.find((it) => it.id === escolhido) ?? cartao.itens[0];
  const classeDa = (i: number) => classeColuna(colunas[i], i);
  // a última coluna é a da tendência
  const colTendencia = colunas.length - 1;
  const ordena = (i: number) =>
    cartao.ordenar !== false &&
    i < colTendencia &&
    colunas[i]?.ordenavel !== false &&
    colunaOrdena(celulasDa(i));
  return (
    <CaixaCartao cartao={cartao}>
      <div className="duo">
        <div className="scroll-x">
          <table className="tbl tbl-compacta lista-detalhe">
            <CabecalhoOrdenavel
              colunas={colunas}
              ordem={ordem}
              ordena={ordena}
              onOrdenar={(i) => setOrdem((atual) => proximaOrdem(atual, i, celulasDa(i)))}
            />
            <tbody>
              {itens.map((it) => {
                const [primeira, ...outras] = it.celulas;
                const marcado = it.id === atual?.id;
                return (
                  // o botão da primeira célula é o que vale no teclado; o clique na linha é atalho
                  <tr
                    key={it.id}
                    className={marcado ? 'prow cur' : 'prow'}
                    onClick={() => setEscolhido(it.id)}
                  >
                    <th
                      scope="row"
                      className={[classeDa(0), primeira ? classeCelula(primeira) : '']
                        .filter(Boolean)
                        .join(' ')}
                    >
                      <button type="button" className="prow-btn" aria-pressed={marcado}>
                        {primeira?.valor != null ? formatarExibicao(primeira.valor) : ''}
                      </button>
                    </th>
                    {outras.map((c, j) => (
                      <td key={j} className={[classeDa(j + 1), classeCelula(c)].filter(Boolean).join(' ')}>
                        <ConteudoCelula celula={c} />
                      </td>
                    ))}
                    <td className={classeDa(colTendencia)}>
                      <Faisca
                        realizado={it.tendencia.realizado}
                        comparacao={it.tendencia.comparacao}
                        w={90}
                        h={24}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {atual && (
          <div className="duo-detalhe">
            <h3>{atual.detalhe.titulo}</h3>
            <Linhas grafico={atual.detalhe.grafico} aria={atual.detalhe.titulo} altura={210} />
          </div>
        )}
      </div>
    </CaixaCartao>
  );
}
