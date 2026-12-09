import type { CartaoVendas as Dados } from '../../../contracts/vendas';
import { Andamento } from './Andamento';
import { Canais } from './Canais';
import { DozeMeses } from './DozeMeses';
import { Fatores } from './Fatores';
import { LinhasProduto } from './LinhasProduto';
import { OutrosMeses } from './OutrosMeses';
import { Participacao } from './Participacao';
import { Ritmo } from './Ritmo';

/**
 * Os cartões de Vendas no padrão visual M3.8 (prefixo vd-, mockup M3.6.4), pelo `tipo`. Cada um é um
 * `CartaoGrande` de `src/components/padrao/` com o gráfico próprio de Vendas dentro.
 */
export function CartaoVendas({ cartao }: { cartao: Dados }) {
  switch (cartao.tipo) {
    case 'vd-andamento':
      return <Andamento cartao={cartao} />;
    case 'vd-fatores':
      return <Fatores cartao={cartao} />;
    case 'vd-ritmo':
      return <Ritmo cartao={cartao} />;
    case 'vd-outros-meses':
      return <OutrosMeses cartao={cartao} />;
    case 'vd-linhas':
      return <LinhasProduto cartao={cartao} />;
    case 'vd-canais':
      return <Canais cartao={cartao} />;
    case 'vd-doze-meses':
      return <DozeMeses cartao={cartao} />;
    case 'vd-participacao':
      return <Participacao cartao={cartao} />;
    default:
      return null;
  }
}
