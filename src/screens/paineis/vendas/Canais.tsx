import { CartaoGrande, Leitura } from '../../../components/padrao/CartaoGrande';
import { ItemLegenda, LegendaGrafico } from '../../../components/padrao/LegendaGrafico';
import { setaDoDelta } from '../../../components/padrao/status';
import { Trechos } from '../../../components/Trechos';
import type { CartaoVdCanais } from '../../../contracts/vendas';
import { reais2 } from './formato';
import './Vendas.css';

// a meta fica a 80% da barra em todos os canais (o traço no mesmo lugar)
const META_POS = 80;

/**
 * Canais (manual 5.9): cada canal contra a própria meta, com o traço laranja sempre a 80% da barra. Vendido
 * azul cheio, projeção listrada azul e, quando a projeção não chega, a falta listrada vermelha.
 */
export function Canais({ cartao: c }: { cartao: CartaoVdCanais }) {
  const L = c.legenda;
  return (
    <CartaoGrande
      titulo={c.titulo}
      largura={c.largura}
      explicacaoSimples={c.explicacaoSimples}
      textosDaCaixa={[c.explicacao]}
      regra={c.regra}
      telaDestino={c.telaDestino}
      status={c.status}
      id={c.id}
      className="vd-cn"
      legenda={
        <LegendaGrafico>
          <ItemLegenda marca="vd-real-q" nome={L.vendido} />
          <ItemLegenda marca="vd-proj-q" nome={L.projecao} />
          {c.itens.some((it) => it.projecao < it.meta) && <ItemLegenda marca="vd-falta-q" nome={L.falta} />}
          <ItemLegenda marca="vd-mk-meta" nome={L.meta} />
        </LegendaGrafico>
      }
    >
      <div className="vd-cn-b">
        {c.itens.map((it) => {
          // posição na barra (geometria): a meta do canal em 80%
          const pos = (v: number) => Math.min(100, (v / it.meta) * META_POS);
          const pv = pos(it.vendido);
          const pp = pos(it.projecao);
          return (
            <div key={it.nome} className="vd-cn-i">
              <div className="vd-cn-h">
                <span className="vd-cn-n">{it.nome}</span>
                <b className="vd-cn-p">
                  {it.pct}
                  <small> {L.daMeta}</small>
                </b>
              </div>
              <div
                className="vd-cn-bar"
                role="img"
                aria-label={`${it.nome}: ${L.vendido.toLowerCase()} R$ ${reais2(it.vendido)}, ${L.projecao.toLowerCase()} R$ ${reais2(it.projecao)} de R$ ${reais2(it.meta)}`}
              >
                <span className="vd-rg-t real" style={{ left: 0, width: `${pv}%` }} />
                <span
                  className="vd-rg-t proj"
                  style={{ left: `${pv}%`, width: `${Math.max(0, pp - pv)}%` }}
                />
                {pp < META_POS && (
                  <span className="vd-rg-t falta" style={{ left: `${pp}%`, width: `${META_POS - pp}%` }} />
                )}
                <i className="vd-cn-mk" style={{ left: `${META_POS}%` }} />
              </div>
              <div className="vd-cn-l">
                <span>
                  {L.projecao} <b>R$ {reais2(it.projecao)}</b> de R$ {reais2(it.meta)}
                </span>
                <span className={`vgx-t-d ${it.ruim ? 't-crit' : 't-ok'}`}>
                  {setaDoDelta(it.diferenca)}
                  {it.diferenca}
                </span>
              </div>
              <div className="vd-cn-l2">
                <span>
                  {L.vendidoAteHoje} R$ {reais2(it.vendido)}
                </span>
                <span>{it.vendedores}</span>
              </div>
            </div>
          );
        })}
        <Leitura>
          <Trechos trechos={c.conclusao} />
        </Leitura>
      </div>
    </CartaoGrande>
  );
}
