import { CascataCaixa } from '../../components/padrao/CascataCaixa';
import type { CartaoSecaoVgx as Dados } from '../../contracts/visaoGeralNovo';
import { CartaoAndamento } from './CartaoAndamento';
import { CartaoPar } from './CartaoPar';

/**
 * Os cartões de seção da Visão geral no padrão visual M3.8 (prefixo vgx-), pelo `tipo`: a cascata do Caixa
 * nos próximos dias (comum), o andamento das vendas no mês e os dois blocos lado a lado (Estoque e Compras).
 */
export function CartaoSecaoVgx({ cartao }: { cartao: Dados }) {
  switch (cartao.tipo) {
    case 'vgx-janelas':
      return <CascataCaixa cartao={cartao} />;
    case 'vgx-andamento':
      return <CartaoAndamento cartao={cartao} />;
    case 'vgx-par':
      return <CartaoPar cartao={cartao} />;
  }
}
