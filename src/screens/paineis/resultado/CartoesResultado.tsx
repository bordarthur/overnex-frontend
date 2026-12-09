import type { Cartao } from '../../../contracts/painel';
import { ehCartaoMesAMes } from '../../../contracts/resultado';
import { CartaoPainel } from '../CartaoPainel';
import type { PropsCartoesTela } from '../CartoesDaTela';
import { linhasDoResultado } from './linhas';
import { MesAMes } from './MesAMes';
import { TabelaResultado } from './TabelaResultado';
import './Resultado.css';

/** Um cartão do Resultado no padrão M3.8 (mockup M3.10.3); o que não tem versão nova fica como sempre. */
function CartaoResultado({ cartao }: { cartao: Cartao }) {
  if (ehCartaoMesAMes(cartao)) return <MesAMes cartao={cartao} />;
  // a tabela vira cartões em tela estreita: cada célula leva o nome da coluna
  if (cartao.tipo === 'tabela' && !cartao.nomes && !cartao.link) return <TabelaResultado cartao={cartao} />;
  return <CartaoPainel cartao={cartao} />;
}

/**
 * Cartões do Resultado no padrão M3.8: um embaixo do outro, na ordem da API; dois seguidos que somam 12
 * colunas ficam lado a lado, em metades iguais (empilham abaixo de 950 px).
 */
export function CartoesResultado({ cartoes }: PropsCartoesTela) {
  return (
    <div className="res-painel">
      {linhasDoResultado(cartoes).map((l) =>
        l.par ? (
          <div key={`${l.cartoes[0].id}+${l.cartoes[1].id}`} className="res-par">
            <CartaoResultado cartao={l.cartoes[0]} />
            <CartaoResultado cartao={l.cartoes[1]} />
          </div>
        ) : (
          <CartaoResultado key={l.cartao.id} cartao={l.cartao} />
        ),
      )}
    </div>
  );
}
