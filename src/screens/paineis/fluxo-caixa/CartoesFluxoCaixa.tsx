import type { Cartao } from '../../../contracts/painel';
import { CartaoPainel } from '../CartaoPainel';
import type { PropsCartoesTela } from '../CartoesDaTela';
import { linhasDoResultado } from '../resultado/linhas';
import { TabelaResultado } from '../resultado/TabelaResultado';
import './FluxoCaixa.css';

/** Um cartão do Fluxo de caixa no padrão M3.8 (mockup M3.9.2). */
function CartaoFluxo({ cartao }: { cartao: Cartao }) {
  // a tabela vira cartões em tela estreita: cada célula leva o nome da coluna
  if (cartao.tipo === 'tabela' && !cartao.nomes && !cartao.link) return <TabelaResultado cartao={cartao} />;
  return <CartaoPainel cartao={cartao} />;
}

/**
 * Cartões do Fluxo de caixa no padrão M3.8: um embaixo do outro, na ordem da API; dois seguidos que somam
 * 12 colunas ficam lado a lado, em metades iguais (empilham abaixo de 1150 px), como no mockup.
 */
export function CartoesFluxoCaixa({ cartoes }: PropsCartoesTela) {
  return (
    <div className="fc-painel">
      {linhasDoResultado(cartoes).map((l) =>
        l.par ? (
          <div key={`${l.cartoes[0].id}+${l.cartoes[1].id}`} className="fc-par">
            <CartaoFluxo cartao={l.cartoes[0]} />
            <CartaoFluxo cartao={l.cartoes[1]} />
          </div>
        ) : (
          <CartaoFluxo key={l.cartao.id} cartao={l.cartao} />
        ),
      )}
    </div>
  );
}
