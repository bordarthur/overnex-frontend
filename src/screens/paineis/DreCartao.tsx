import { useState } from 'react';
import { Faisca } from '../../charts/Faisca';
import { Pill } from '../../components/Pill';
import type { CartaoDre } from '../../contracts/painel';
import { formatarPct, formatarValor } from '../../format';
import { STATUS } from '../../theme/status';
import { CelulaConta, RodapeArvore, SeletorNivel } from './ArvoreConta';
import { classeDaLinha, linhasVisiveis, useArvore, type Nivel } from './arvoreDre';
import { CaixaCartao } from './CaixaCartao';
import './DreCartao.css';

/** DRE gerencial em árvore: níveis, abrir e fechar cada conta, "Só desvios" e a tendência de 6 meses. */
export function DreCartao({ cartao }: { cartao: CartaoDre }) {
  const { linhas, escala } = cartao;
  const { nivel, abertas, comFilhos, escolherNivel, alternar } = useArvore(linhas, cartao.nivelInicial);
  const [soDesvios, setSoDesvios] = useState(false);
  const numero = (v: number, comSinal = false) =>
    formatarValor(
      { valor: v, unidade: escala.unidade, casas: escala.casas, sufixo: escala.sufixo },
      { comSinal },
    );
  // o nome da coluna da tendência, que vai em cada célula (a tabela que vira cartões no Resultado)
  const rotuloTendencia = `6 meses · - - ${cartao.rotuloComparacao.toLowerCase()}`;
  const maiorNivel = Math.max(...cartao.niveis) as Nivel;

  const controle = (
    <div className="dre-tools">
      <SeletorNivel niveis={cartao.niveis} nivel={nivel} onMudar={escolherNivel} />
      <button
        type="button"
        className="tgl"
        aria-pressed={soDesvios}
        onClick={() => {
          // como no mockup: ao ligar, abre tudo para mostrar onde está cada desvio
          if (!soDesvios) escolherNivel(maiorNivel);
          setSoDesvios(!soDesvios);
        }}
      >
        <span className="sw" aria-hidden="true" />
        Só desvios
      </button>
    </div>
  );

  return (
    <CaixaCartao cartao={cartao} controle={controle}>
      <div className="scroll-x">
        <table className="tbl dre">
          <thead>
            <tr>
              <th className="l" scope="col">
                {cartao.rotuloConta}
              </th>
              <th scope="col">Realizado</th>
              <th scope="col">% receita bruta</th>
              <th scope="col">{cartao.rotuloComparacao}</th>
              <th scope="col">Diferença</th>
              <th scope="col">Dif. %</th>
              <th className="l" scope="col">
                Farol
              </th>
              <th scope="col">
                6 meses{' '}
                <span className="muted dre-th-nota">· - - {cartao.rotuloComparacao.toLowerCase()}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {linhasVisiveis(linhas, abertas, soDesvios).map((l) => {
              const aberta = abertas.has(l.id);
              const tom = l.tomDiferenca ? STATUS[l.tomDiferenca].classe : null;
              const fundo = l.destacarDiferenca && tom ? ` cfl-${tom}` : '';
              return (
                <tr key={l.id} className={classeDaLinha(l, aberta)}>
                  <CelulaConta
                    linha={l}
                    aberta={aberta}
                    temFilhos={comFilhos.has(l.id)}
                    onAlternar={alternar}
                    recuo={20}
                  />
                  <td data-label="Realizado">{numero(l.realizado)}</td>
                  <td className="muted" data-label="% receita bruta">
                    {formatarPct(l.percentualReceitaBruta)}
                  </td>
                  <td data-label={cartao.rotuloComparacao}>{numero(l.comparacao)}</td>
                  <td className={`${tom ? `t-${tom}` : ''}${fundo}`} data-label="Diferença">
                    {numero(l.diferenca, true)}
                  </td>
                  <td
                    className={l.destacarDiferenca && tom ? `t-${tom}${fundo}` : 'muted'}
                    data-label="Dif. %"
                  >
                    {l.diferencaPercentual == null
                      ? '–'
                      : formatarValor({ valor: l.diferencaPercentual, unidade: 'pct' }, { comSinal: true })}
                  </td>
                  <td className="l" data-label="Farol">
                    <Pill status={l.status} />
                  </td>
                  <td data-label={rotuloTendencia}>
                    <span className="dre-tend">
                      {l.tendencia.unidade && (
                        <span
                          className="dre-tend-un"
                          title={l.tendencia.unidade === 'pct' ? 'Em % da receita bruta' : 'Em reais'}
                        >
                          {l.tendencia.unidade === 'pct' ? '%' : '$'}
                        </span>
                      )}
                      <Faisca realizado={l.tendencia.realizado} comparacao={l.tendencia.comparacao} />
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <RodapeArvore rodape={cartao.rodape} />
    </CaixaCartao>
  );
}
