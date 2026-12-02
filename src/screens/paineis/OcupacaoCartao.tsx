import type { CartaoOcupacao } from '../../contracts/painel';
import { formatarValor } from '../../format';
import { STATUS } from '../../theme/status';
import { CaixaCartao } from './CaixaCartao';
import './Logistica.css';

/**
 * Ocupação dos veículos: o trilho tem escala fixa (de 0 a `escala.max`), com as marcas das faixas; a
 * barra leva a cor do status de cada veículo, e a sobrecarga fica hachurada.
 */
export function OcupacaoCartao({ cartao }: { cartao: CartaoOcupacao }) {
  const { escala, faixas, itens } = cartao;
  const max = escala.max || 100;
  const pos = (v: number) => `${(Math.min(max, Math.max(0, v)) / max) * 100}%`;
  const marcas = faixas.slice(0, -1).map((f) => f.ate);
  const classe = (s: CartaoOcupacao['itens'][number]['status']) =>
    s ? `lo-st-${STATUS[s].classe}` : 'lo-st-neutro';
  return (
    <CaixaCartao cartao={cartao}>
      <div className="legend legend-grafico lo-leg">
        {faixas.map((f, j) => (
          <span key={f.rotulo}>
            <i
              className={`lo-sq ${classe(f.status)}${j === faixas.length - 1 ? ' lo-sobre' : ''}`}
              aria-hidden="true"
            />
            {f.rotulo}
          </span>
        ))}
      </div>
      <div className="lo-oc">
        <div className="lo-oc-escala" aria-hidden="true">
          <span />
          <span className="lo-oc-regua">
            {marcas.map((m) => (
              <em key={m} style={{ left: pos(m) }}>
                {formatarValor({ valor: m, unidade: escala.unidade, casas: 0 })}
              </em>
            ))}
          </span>
          <span />
        </div>
        {itens.map((it) => (
          <div key={it.id} className="lo-oc-linha">
            <span className="lo-oc-nome">
              <b>{it.rotulo}</b>
              {it.sub && <span className="r-sub">{it.sub}</span>}
            </span>
            <span
              className="lo-oc-trilho"
              role="img"
              aria-label={`${it.rotulo}: ${formatarValor(it.valor)} da capacidade${it.detalhe ? `, ${it.detalhe}` : ''}`}
            >
              {marcas.map((m) => (
                <i key={m} className="lo-oc-marca" style={{ left: pos(m) }} />
              ))}
              <span
                className={`lo-oc-barra ${classe(it.status)}${it.sobrecarga ? ' lo-sobre' : ''}`}
                style={{ width: pos(it.valor.valor) }}
              />
            </span>
            <span className="lo-oc-valor">
              <b
                className={
                  it.status && it.status !== 'saudavel' ? `num t-${STATUS[it.status].classe}` : 'num'
                }
              >
                {formatarValor(it.valor)}
              </b>
              {it.detalhe && <span className="r-sub">{it.detalhe}</span>}
            </span>
          </div>
        ))}
      </div>
    </CaixaCartao>
  );
}
