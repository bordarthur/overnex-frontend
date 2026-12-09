import type { CartaoClientes as Dados } from '../../../contracts/clientes';
import { AbcCl } from './AbcCl';
import { AtendTicket } from './AtendTicket';
import { Cesta } from './Cesta';
import { DiaSemana } from './DiaSemana';
import { FaixasTicket } from './FaixasTicket';
import { ItensCurva } from './ItensCurva';

/**
 * Os cartões de Clientes e atendimentos no padrão visual M3.8 (prefixo cl-, mockup M3.7.0), pelo `tipo`.
 * Cada um é um `CartaoGrande` de `src/components/padrao/` com o gráfico próprio de Clientes dentro.
 */
export function CartaoClientes({ cartao }: { cartao: Dados }) {
  switch (cartao.tipo) {
    case 'cl-atend-ticket':
      return <AtendTicket cartao={cartao} />;
    case 'cl-abc':
      return <AbcCl cartao={cartao} />;
    case 'cl-itens':
      return <ItensCurva cartao={cartao} />;
    case 'cl-dia-semana':
      return <DiaSemana cartao={cartao} />;
    case 'cl-faixas':
      return <FaixasTicket cartao={cartao} />;
    case 'cl-cesta':
      return <Cesta cartao={cartao} />;
    default:
      return null;
  }
}
