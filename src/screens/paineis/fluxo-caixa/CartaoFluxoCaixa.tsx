import type { CartaoFluxoCaixa as Cartao } from '../../../contracts/fluxoCaixa';
import { Destinos } from './Destinos';
import { Ponte } from './Ponte';

/** Os cartões novos do Fluxo de caixa (`fc-…`). */
export function CartaoFluxoCaixa({ cartao }: { cartao: Cartao }) {
  if (cartao.tipo === 'fc-destinos') return <Destinos cartao={cartao} />;
  return <Ponte cartao={cartao} />;
}
