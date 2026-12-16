import { useState } from 'react';
import { CartaoGrande, Leitura } from '../../../components/padrao/CartaoGrande';
import { ItemLegenda, LegendaGrafico } from '../../../components/padrao/LegendaGrafico';
import { Sinal } from '../../../components/padrao/Sinal';
import { classeDoStatus } from '../../../components/padrao/status';
import { Trechos } from '../../../components/Trechos';
import type {
  CartaoRpCobrar,
  CartaoRpLimite,
  CartaoRpModulo,
  CartaoRpSafra,
} from '../../../contracts/receberPagar';
import { formatarMoeda, formatarPct, formatarValor } from '../../../format';
import { usePrimeiros } from '../usePrimeiros';
import { VerMais } from '../VerMais';
import '../../../components/padrao/Tabela.css';
import './Tabelas.css';

const cheio = (v: number) => formatarMoeda(v, { compacto: false });

/**
 * Inadimplência por mês de vencimento (manual 5.18): cada célula é uma pílula com o fundo leve na cor
 * que veio da API (a comparação com a média na mesma idade); o mês que ainda não chegou na idade fica
 * com o traço, sem pílula.
 */
export function SafraCartao({ cartao: c }: { cartao: CartaoRpSafra }) {
  return (
    <CartaoGrande
      titulo={c.titulo}
      largura={c.largura}
      explicacaoSimples={c.explicacaoSimples}
      textosDaCaixa={[c.explicacao]}
      regra={c.regra}
      telaDestino={c.telaDestino}
      status={c.status}
      className="rp-card rp-sf rp-par"
      id={c.id}
      legenda={
        <LegendaGrafico>
          {c.legenda.map((x) => (
            <ItemLegenda key={x.status} marca={`rp-sf-q ${classeDoStatus(x.status)}`} nome={x.rotulo} />
          ))}
        </LegendaGrafico>
      }
    >
      <div className="rp-par-b">
        <div className="rp-tb-w">
          <table className="vd-tb rp-sf-tb">
            <thead>
              <tr>
                {c.colunas.map((cn, i) => (
                  <th key={i} scope="col">
                    {cn}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {c.linhas.map((l) => (
                <tr key={l.mes}>
                  <th scope="row">{l.mes}</th>
                  {l.celulas.map((x, i) => (
                    <td key={i}>
                      {x.valor == null ? (
                        <span className="rp-sf-c vazio" title={c.vazioDica ?? undefined}>
                          {c.vazio}
                        </span>
                      ) : (
                        <span className={`rp-sf-c ${classeDoStatus(x.status)}`}>
                          {formatarPct(x.valor, 1)}
                        </span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row">{c.media.rotulo}</th>
                {c.media.valores.map((v, i) => (
                  <td key={i}>{formatarPct(v, 1)}</td>
                ))}
              </tr>
            </tfoot>
          </table>
        </div>
        <Leitura>
          <Trechos trechos={c.leitura} />
        </Leitura>
      </div>
    </CartaoGrande>
  );
}

/**
 * Separador do módulo (manual 5.19): a pílula, a frase e o fio até o fim da linha. Tudo depois dele só
 * vem para quem tem o módulo.
 */
export function SeparadorModulo({ cartao: c }: { cartao: CartaoRpModulo }) {
  return (
    <div className={`s${c.largura} rp-mod`} data-cartao={c.id} role="separator" aria-label={c.rotulo}>
      <span className="rp-mod-t">{c.rotulo}</span>
      <span className="rp-mod-x">{c.texto}</span>
    </div>
  );
}

/** O motivo embaixo do nome, com o losango (manual 5.15 e 5.20). */
function Motivo({ texto }: { texto: string | null }) {
  if (!texto) return null;
  return (
    <span className="rp-mot t-warn">
      <Sinal status="atencao" tamanho="texto" />
      {texto}
    </span>
  );
}

/**
 * Quem cobrar hoje (manual 5.20): os maiores vencidos, na ordem da API; a linha com motivo tem o filete
 * laranja; a chance com o sinal antes da palavra. Mostra as `primeiras` linhas e "Ver todos".
 */
export function CobrarCartao({ cartao: c }: { cartao: CartaoRpCobrar }) {
  const [todos, setTodos] = useState(false);
  const linhas = todos ? c.linhas : c.linhas.slice(0, c.primeiras);
  return (
    <CartaoGrande
      titulo={c.titulo}
      largura={c.largura}
      explicacaoSimples={c.explicacaoSimples}
      textosDaCaixa={[c.explicacao]}
      regra={c.regra}
      telaDestino={c.telaDestino}
      status={c.status}
      className="rp-card rp-cb rp-tab"
      id={c.id}
      legenda={
        <LegendaGrafico>
          <span className="rp-leg-txt">{c.legenda.rotulo}</span>
          {c.legenda.itens.map((x) => (
            <span key={x.status} className="rp-leg-s">
              <Sinal status={x.status} tamanho="texto" />
              {x.rotulo}
            </span>
          ))}
        </LegendaGrafico>
      }
    >
      <div className="rp-tab-b">
        <div className="rp-tb-w">
          <table className="vd-tb rp-tb2">
            <thead>
              <tr>
                {c.colunas.map((cn, i) => (
                  <th
                    key={i}
                    scope="col"
                    className={i === 4 ? 'rp-esq rp-vend' : i === 3 ? 'rp-esq' : undefined}
                  >
                    {cn}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {linhas.map((x) => (
                <tr key={x.nome} className={x.motivo ? 'st-warn' : undefined}>
                  <th scope="row">
                    <span className="rp-nm">{x.nome}</span>
                    <Motivo texto={x.motivo} />
                  </th>
                  <td className="rp-tb-t">{cheio(x.vencido)}</td>
                  <td>{formatarValor({ valor: x.atraso, unidade: 'dias' })}</td>
                  <td className="rp-esq">
                    {x.chanceStatus ? (
                      <span className="rp-chance" title={x.chance}>
                        <Sinal status={x.chanceStatus} tamanho="texto" />
                        <span className="rp-chance-t">{x.chance}</span>
                      </span>
                    ) : (
                      <span className="vd-neutro">{x.chance}</span>
                    )}
                  </td>
                  {/* sem vendedor nos títulos, a API manda a lista sem a coluna */}
                  {c.colunas.length > 4 && <td className="rp-esq rp-vend">{x.vendedor}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {c.linhas.length > c.primeiras && (
          <button type="button" className="rp-mais" aria-expanded={todos} onClick={() => setTodos((t) => !t)}>
            {todos ? c.botoes.menos : c.botoes.todos}
          </button>
        )}
        <Leitura>
          <Trechos trechos={c.leitura} />
        </Leitura>
      </div>
    </CartaoGrande>
  );
}

/**
 * Clientes acima do limite de crédito (manual 5.20): o excesso em "+R$" 600 vermelho e a nota embaixo.
 * Com `primeiras`, mostra só as primeiras linhas (na ordem da API) e o botão para o resto.
 */
export function LimiteCartao({ cartao: c }: { cartao: CartaoRpLimite }) {
  const { visiveis, escondidos, total, todos, alternar } = usePrimeiros(c.linhas, c.primeiras);
  return (
    <CartaoGrande
      titulo={c.titulo}
      largura={c.largura}
      explicacaoSimples={c.explicacaoSimples}
      textosDaCaixa={[c.explicacao]}
      regra={c.regra}
      telaDestino={c.telaDestino}
      status={c.status}
      className="rp-card rp-lm rp-tab"
      id={c.id}
    >
      <div className="rp-tab-b">
        <div className="rp-tb-w">
          <table className="vd-tb rp-tb2">
            <thead>
              <tr>
                {c.colunas.map((cn, i) => (
                  <th key={i} scope="col" className={i === 1 ? 'rp-lim' : undefined}>
                    {cn}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visiveis.map((x) => (
                <tr key={x.nome} className={x.motivo ? 'st-warn' : undefined}>
                  <th scope="row">
                    <span className="rp-nm">{x.nome}</span>
                    <Motivo texto={x.motivo} />
                  </th>
                  <td className="rp-lim">{cheio(x.limite)}</td>
                  <td>{cheio(x.aberto)}</td>
                  <td className="rp-exc">{formatarMoeda(x.excesso, { compacto: false, comSinal: true })}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <VerMais
          className="rp-mais"
          escondidos={escondidos}
          total={total}
          todos={todos}
          onAlternar={alternar}
          rotuloMais={c.botoes?.todos}
          rotuloMenos={c.botoes?.menos}
        />
        <p className="rp-nota">{c.nota}</p>
        <Leitura>
          <Trechos trechos={c.leitura} />
        </Leitura>
      </div>
    </CartaoGrande>
  );
}
