import type { CartaoPessoas as Cartao } from '../../../contracts/pessoas';
import { Composicao } from './Composicao';
import { Mudancas } from './Mudancas';
import './Pessoas.css';

/** Os cartões do padrão M3.8 próprios do painel Pessoas (`pes-…`). */
export function CartaoPessoas({ cartao }: { cartao: Cartao }) {
  switch (cartao.tipo) {
    case 'pes-mudancas':
      return <Mudancas cartao={cartao} />;
    case 'pes-composicao':
      return <Composicao cartao={cartao} />;
  }
}
