import type { CartaoRfv } from '../../contracts/painel';
import { formatarValor } from '../../format';
import { CaixaCartao } from './CaixaCartao';
import { useSegmento } from './consultaPainel';
import './Rfv.css';
import './Segmentos.css';

/**
 * Matriz RFV 5×5 e os segmentos com o que fazer (Carteira de clientes). Escolher um segmento, no
 * quadro ou na lista, filtra as listas ligadas a este cartão; escolher de novo tira o filtro.
 */
export function RfvCartao({ cartao }: { cartao: CartaoRfv }) {
  const { escolhido, escolher } = useSegmento(cartao.id);
  const porId = new Map(cartao.segmentos.map((s) => [s.id, s]));
  const sel = escolhido?.id ?? null;
  const alternar = (id: string) => {
    const s = porId.get(id);
    if (!s) return;
    escolher(sel === id ? null : { id: s.id, nome: s.nome, estilo: s.estilo });
  };
  const classe = (id: string) => {
    const s = porId.get(id);
    return [s ? `seg-${s.estilo}` : '', sel && sel !== id ? 'apagado' : '', sel === id ? 'escolhido' : '']
      .filter(Boolean)
      .join(' ');
  };
  const n = (v: Parameters<typeof formatarValor>[0]) => formatarValor(v);
  const limpar = sel && (
    <button type="button" className="link" onClick={() => escolher(null)}>
      {cartao.rotuloLimpar}
    </button>
  );
  return (
    <CaixaCartao cartao={cartao} controle={limpar}>
      <div className="rfv">
        <div
          className="rfv-mtz"
          role="group"
          aria-label={`${cartao.titulo}: ${cartao.eixos.linhas} nas linhas, ${cartao.eixos.colunas} nas colunas`}
        >
          <div className="rfv-mtz-y" aria-hidden="true">
            {cartao.eixos.linhas} →
          </div>
          {cartao.grade.flatMap((linha, i) =>
            linha.map((c, j) => {
              const nome = porId.get(c.segmento)?.nome ?? c.segmento;
              return (
                <button
                  key={`${i}-${j}`}
                  type="button"
                  className={`rfv-cel ${classe(c.segmento)}`}
                  style={{ gridRow: i + 1, gridColumn: j + 2 }}
                  aria-pressed={sel === c.segmento}
                  aria-label={`${nome}: ${n(c.clientes)} clientes`}
                  onClick={() => alternar(c.segmento)}
                >
                  <span className="rfv-cel-n" aria-hidden="true">
                    {nome}
                  </span>
                  <b aria-hidden="true">{n(c.clientes)}</b>
                </button>
              );
            }),
          )}
          <div className="rfv-mtz-x" aria-hidden="true">
            <span>← {cartao.eixos.inicio}</span>
            <b>{cartao.eixos.colunas}</b>
            <span>{cartao.eixos.fim} →</span>
          </div>
        </div>
        <ul className="rfv-segs" aria-label="Segmentos e o que fazer">
          {cartao.segmentos.map((s) => (
            <li key={s.id}>
              <button
                type="button"
                className={`rfv-seg ${classe(s.id)}`}
                aria-pressed={sel === s.id}
                onClick={() => alternar(s.id)}
              >
                <i className="seg-amostra" aria-hidden="true" />
                <span className="rfv-seg-nome">{s.nome}</span>
                <span className="rfv-seg-num">
                  <b>{n(s.clientes)}</b> clientes · {n(s.receita)} · {n(s.participacao)}
                </span>
                <span className="rfv-seg-acao">{s.acao}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </CaixaCartao>
  );
}
