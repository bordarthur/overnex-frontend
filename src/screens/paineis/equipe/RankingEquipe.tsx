import { Sinal } from '../../../components/padrao/Sinal';
import type { CartaoContraMeta, ItemContraMeta } from '../../../contracts/painel';
import { formatarValor } from '../../../format';
import { STATUS } from '../../../theme/status';
import { usePrimeiros } from '../usePrimeiros';
import { VerMais } from '../VerMais';
import { MolduraEquipe } from './MolduraEquipe';
import '../ContraMeta.css';
import './Equipe.css';

/**
 * Ranking por projeção no cartão grande: a barra é a projeção (azul quando bateu a meta, laranja quando
 * ficou abaixo, sem vermelho) e o traço é a meta de cada vendedor; o atingimento leva o sinal do status.
 * Com `limite`, só os primeiros do ranking e o "Ver mais"; a escala continua a de todos.
 */
export function RankingEquipe({ cartao }: { cartao: CartaoContraMeta }) {
  // mesma escala para todos, para as barras serem comparáveis (só geometria)
  const escala = Math.max(...cartao.itens.flatMap((it) => [it.realizado.valor, it.meta.valor]), 1) * 1.04;
  const pos = (v: number) => `${Math.min(1, Math.max(0, v / escala)) * 100}%`;
  const { visiveis, escondidos, total, todos, alternar } = usePrimeiros(cartao.itens, cartao.limite);
  return (
    <MolduraEquipe cartao={cartao}>
      {cartao.itens.length === 0 ? (
        <p className="empty">Nada para mostrar com esses filtros.</p>
      ) : (
        <>
          <ol className="rank eq-rank">
            {visiveis.map((it, i) => (
              <li key={it.nome} className="rank-row">
                <span className="rk">{i + 1}</span>
                <span className="r-name">
                  {it.nome}
                  {it.detalhe && <span className="canal">{it.detalhe}</span>}
                </span>
                <span className="abar" aria-hidden="true">
                  <span
                    className={`ab-v ${STATUS[it.status].classe}`}
                    style={{ width: pos(it.realizado.valor) }}
                  />
                  <i style={{ left: pos(it.meta.valor) }} />
                  <em style={{ left: pos(it.meta.valor) }}>
                    {cartao.rotuloMeta} {formatarValor(it.meta)}
                  </em>
                </span>
                <span className="right num">
                  <Atingimento item={it} />
                </span>
                <span className="right num rank-valor">
                  <b>{formatarValor(it.realizado)}</b>
                  <span className="r-sub">{cartao.rotuloRealizado}</span>
                </span>
              </li>
            ))}
          </ol>
          <VerMais escondidos={escondidos} total={total} todos={todos} onAlternar={alternar} />
        </>
      )}
    </MolduraEquipe>
  );
}

function Atingimento({ item }: { item: ItemContraMeta }) {
  return (
    <span className="pct">
      <Sinal status={item.status} tamanho="texto" />
      {formatarValor(item.atingimento)}
    </span>
  );
}
