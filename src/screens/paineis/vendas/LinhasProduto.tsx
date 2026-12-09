import { CartaoGrande, Leitura } from '../../../components/padrao/CartaoGrande';
import { Trechos } from '../../../components/Trechos';
import type { CartaoVdLinhas, LinhaProduto } from '../../../contracts/vendas';
import { formatarRotulo, MENOS } from '../../../format';
import { reais0, reais2 } from './formato';
import '../../../components/padrao/Tabela.css';
import './Vendas.css';

/** Diferença em pontos percentuais, com o sinal: "+3,0 p.p.", "−1,9 p.p.". */
const pp = (v: number) => `${v > 0 ? '+' : v < 0 ? MENOS : ''}${formatarRotulo(Math.abs(v), 'qtd', 1)} p.p.`;
const seta = (v: number) => (v > 0 ? '▲ ' : v < 0 ? '▼ ' : '');

/**
 * Linhas de produto: receita, participação (com a barrinha cinza) e margem, contra a média de 3 meses. A
 * diferença da participação é sempre cinza; a da margem vem com a cor pronta (`difMargemRuim`). No celular,
 * saem as diferenças e a barrinha: a tabela cabe sem rolar para o lado.
 */
export function LinhasProduto({ cartao: c }: { cartao: CartaoVdLinhas }) {
  const maxPart = Math.max(...c.linhas.map((l) => l.part)) || 1;
  const linha = (l: LinhaProduto, total = false) => (
    <tr key={l.nome} className={total ? 'vd-tb-tot' : undefined}>
      <th scope="row">{l.nome}</th>
      <td>{total ? reais2(l.receita) : reais0(l.receita)}</td>
      <td>
        <span className="vd-tb-part">
          {!total && (
            <span className="vd-tb-pb" aria-hidden="true">
              <i style={{ width: `${(l.part / maxPart) * 100}%` }} />
            </span>
          )}
          <span className="vd-tb-pv">{l.part}%</span>
        </span>
      </td>
      <td className="vd-tb-d">
        {l.difPart != null && (
          <span className="vd-neutro">
            {seta(l.difPart)}
            {pp(l.difPart)}
          </span>
        )}
      </td>
      <td className="vd-tb-m">{formatarRotulo(l.margem, 'pct', 1)}</td>
      <td className="vd-tb-d">
        {l.difMargem != null && (
          <span className={l.difMargemRuim == null ? 'vd-neutro' : l.difMargemRuim ? 't-crit' : 't-ok'}>
            {seta(l.difMargem)}
            {pp(l.difMargem)}
          </span>
        )}
      </td>
    </tr>
  );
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
      className="vd-lin"
    >
      <div className="vd-lin-b">
        <table className="vd-tb">
          <thead>
            <tr>
              {c.colunas.map((col, i) => (
                <th key={i} scope="col" className={i === 3 || i === 5 ? 'vd-tb-dh' : undefined}>
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>{c.linhas.map((l) => linha(l))}</tbody>
          <tfoot>{linha(c.total, true)}</tfoot>
        </table>
        <Leitura>
          <Trechos trechos={c.conclusao} />
        </Leitura>
      </div>
    </CartaoGrande>
  );
}
