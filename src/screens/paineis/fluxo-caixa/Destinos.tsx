import { useDicaDeTexto } from '../../../components/padrao/DicaDeTexto';
import type { CartaoDestinos } from '../../../contracts/fluxoCaixa';
import { formatarValor } from '../../../format';
import { CaixaCartao } from '../CaixaCartao';

/**
 * "Para onde vai o caixa em 30 dias" (mockup M3.9.2, `fc-destinos`): o total previsto em cima e uma barra
 * por grupo, na parte do total que veio da API. A dica (mouse ou foco) traz o valor cheio e a parte.
 */
export function Destinos({ cartao }: { cartao: CartaoDestinos }) {
  const { alvo, dica } = useDicaDeTexto();
  return (
    <CaixaCartao cartao={cartao}>
      {cartao.total && (
        <p className="fc-total">
          {cartao.total.rotulo} <b>{formatarValor(cartao.total.valor)}</b>
        </p>
      )}
      <ul className="fc-destinos">
        {cartao.itens.map((i) => (
          <li key={i.rotulo} {...alvo(i.dica)}>
            <div className="fc-destino">
              <span>{i.rotulo}</span>
              <b>{formatarValor(i.valor)}</b>
            </div>
            <div className="fc-trilho" aria-hidden="true">
              <i style={{ width: `${Math.min(1, Math.max(0, i.proporcao)) * 100}%` }} />
            </div>
          </li>
        ))}
      </ul>
      {dica}
    </CaixaCartao>
  );
}
