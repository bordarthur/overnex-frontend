import type { CartaoArvoreMensal } from '../../contracts/painel';
import { formatarValor } from '../../format';
import { STATUS } from '../../theme/status';
import { CelulaConta, RodapeArvore, SeletorNivel } from './ArvoreConta';
import { classeDaLinha, linhasVisiveis, useArvore } from './arvoreDre';
import { CaixaCartao } from './CaixaCartao';
import './DreCartao.css';
import './ArvoreMensal.css';

/**
 * Árvore de contas com uma coluna por mês (fluxo de caixa realizado): níveis e abrir e fechar cada
 * conta, como a DRE. Os números, os subtotais e o farol das células vêm prontos da API.
 */
export function ArvoreMensal({ cartao }: { cartao: CartaoArvoreMensal }) {
  const { linhas, escala, colunas } = cartao;
  const { nivel, abertas, comFilhos, escolherNivel, alternar } = useArvore(linhas, cartao.nivelInicial);
  const numero = (v: number) =>
    formatarValor({ valor: v, unidade: escala.unidade, casas: escala.casas, sufixo: escala.sufixo });

  const controle =
    cartao.niveis.length > 1 ? (
      <div className="dre-tools">
        <SeletorNivel niveis={cartao.niveis} nivel={nivel} onMudar={escolherNivel} />
      </div>
    ) : undefined;

  return (
    <CaixaCartao cartao={cartao} controle={controle}>
      <div className="scroll-x">
        <table className="tbl dre arvore-mensal">
          <thead>
            <tr>
              <th className="l" scope="col">
                {cartao.rotuloConta}
              </th>
              {colunas.map((c, i) => (
                <th key={i} scope="col" title={c.titulo} className={c.total ? 'am-total' : undefined}>
                  {c.rotulo}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {linhasVisiveis(linhas, abertas).map((l) => {
              const aberta = abertas.has(l.id);
              return (
                <tr key={l.id} className={classeDaLinha(l, aberta)}>
                  <CelulaConta
                    linha={l}
                    aberta={aberta}
                    temFilhos={comFilhos.has(l.id)}
                    onAlternar={alternar}
                    recuo={18}
                  />
                  {colunas.map((c, i) => {
                    const v = l.valores[i];
                    const fundo = l.fundos?.[i];
                    const classes = [c.total ? 'am-total' : '', fundo ? `cfl-${STATUS[fundo].classe}` : '']
                      .filter(Boolean)
                      .join(' ');
                    return (
                      // o mês em cada célula: no celular, a tabela vira cartões (Fluxo de caixa M3.9.2)
                      <td key={i} className={classes || undefined} data-label={c.rotulo}>
                        {v == null ? '' : numero(v)}
                      </td>
                    );
                  })}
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
