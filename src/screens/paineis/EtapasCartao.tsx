import { Legenda } from '../../components/Legenda';
import type { CartaoEtapas } from '../../contracts/painel';
import { formatarValor } from '../../format';
import { STATUS } from '../../theme/status';
import { CaixaCartao } from './CaixaCartao';
import { usePrimeiros } from './usePrimeiros';
import { VerMais } from './VerMais';
import './Logistica.css';

const numero = (v: number, casas: number) =>
  new Intl.NumberFormat('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas }).format(v);

/**
 * Onde o prazo se perde: uma barra por rota dividida nas etapas, numa escala comum (até o maior total
 * ou o prazo), com a linha tracejada do prazo. A soma das etapas é só a largura da barra (geometria).
 * Com `mostrarPrimeiros`, só as primeiras rotas e o "Ver mais"; a escala continua a de todas.
 */
export function EtapasCartao({ cartao }: { cartao: CartaoEtapas }) {
  const { escala, etapas, itens, limite } = cartao;
  const casas = escala.casas ?? 1;
  const fim =
    Math.max(limite?.valor ?? 0, ...itens.map((it) => it.valores.reduce((a, b) => a + b, 0))) * 1.04 || 1;
  const pos = (v: number) => `${(v / fim) * 100}%`;
  const { visiveis, escondidos, total, todos, alternar } = usePrimeiros(itens, cartao.mostrarPrimeiros);
  return (
    <CaixaCartao cartao={cartao}>
      <Legenda
        className="legend-grafico lo-leg"
        itens={[
          ...etapas.map((e, j) => ({
            marca: `lo-sq lo-et${j}`,
            chave: e.id,
            nome: (
              <>
                {e.nome}
                {e.detalhe && <span className="lo-leg-det"> ({e.detalhe})</span>}
              </>
            ),
          })),
          ...(limite ? [{ marca: 'lo-mk-limite', nome: limite.rotulo, chave: 'limite' }] : []),
        ]}
      />
      <ul className="lo-etapas">
        {visiveis.map((it) => (
          <li key={it.rotulo} className="lo-et-linha">
            <span className="lo-et-nome">
              {it.rotulo}
              {it.sub && <span className="r-sub">{it.sub}</span>}
            </span>
            <span
              className="lo-et-trilho"
              role="img"
              aria-label={`${it.rotulo}: ${etapas
                .map((e, j) => `${e.nome} ${numero(it.valores[j] ?? 0, casas)}`)
                .join(', ')}; total ${formatarValor(it.total)}`}
            >
              {it.valores.map((v, j) => (
                <span key={j} className={`lo-et-seg lo-et${j}`} style={{ width: pos(v) }}>
                  {v / fim >= 0.13 && <em>{numero(v, casas)}</em>}
                </span>
              ))}
              {limite && (
                <i className="lo-et-limite" style={{ left: pos(limite.valor) }} aria-hidden="true" />
              )}
            </span>
            <b
              className={['num lo-et-total', it.status ? `t-${STATUS[it.status].classe}` : '']
                .filter(Boolean)
                .join(' ')}
            >
              {formatarValor(it.total)}
            </b>
          </li>
        ))}
      </ul>
      <VerMais escondidos={escondidos} total={total} todos={todos} onAlternar={alternar} />
    </CaixaCartao>
  );
}
