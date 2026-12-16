import { Legenda } from '../../components/Legenda';
import { formatarEixo } from '../../charts/escala';
import type { CartaoFaixas } from '../../contracts/painel';
import { CaixaCartao } from './CaixaCartao';
import { usePrimeiros } from './usePrimeiros';
import { VerMais } from './VerMais';
import './Faixas.css';

/** Duas barras por faixa (ex.: participação nos atendimentos e na receita). Com `limite`, só as primeiras. */
export function Faixas({ cartao }: { cartao: CartaoFaixas }) {
  const fmt = formatarEixo(cartao.escala);
  // a maior barra ocupa a largura toda; só geometria
  const maior = Math.max(...cartao.linhas.flatMap((l) => l.valores), 1);
  const { visiveis, escondidos, total, todos, alternar } = usePrimeiros(cartao.linhas, cartao.limite);
  return (
    <CaixaCartao cartao={cartao}>
      <Legenda
        className="legend-grafico"
        itens={[
          { marca: 'quadrado-claro', nome: cartao.series[0], chave: 'claro' },
          { marca: 'quadrado-escuro', nome: cartao.series[1], chave: 'escuro' },
        ]}
      />
      <div className="faixas">
        {visiveis.map((l) => (
          <div key={l.rotulo} className="fx">
            <span className="fx-n">{l.rotulo}</span>
            {l.valores.map((v, j) => (
              <div key={j} className="fx-b">
                <span
                  className={j === 0 ? 'b1' : 'b2'}
                  // até 80% da linha: o resto fica para o número
                  style={{ width: `${(v / maior) * 80}%` }}
                  aria-hidden="true"
                />
                <em>
                  <span className="visualmente-oculto">{cartao.series[j]}: </span>
                  {fmt(v)}
                </em>
              </div>
            ))}
          </div>
        ))}
      </div>
      <VerMais escondidos={escondidos} total={total} todos={todos} onAlternar={alternar} />
    </CaixaCartao>
  );
}
