import { Trechos } from '../../../components/Trechos';
import type { CartaoTabela } from '../../../contracts/painel';
import { CaixaCartao } from '../CaixaCartao';
import { Grade } from '../TabelaCartao';

/**
 * A tabela do Resultado (Tabela financeira mês a mês): a de sempre, com o nome da coluna em cada célula,
 * para virar cartões abaixo de 1250 px, como no mockup.
 */
export function TabelaResultado({ cartao }: { cartao: CartaoTabela }) {
  return (
    <CaixaCartao cartao={cartao}>
      <Grade
        tabela={cartao}
        cartao={cartao}
        aviso={cartao.vazio ?? 'Nada para mostrar com esses filtros.'}
        limite={cartao.limite ?? undefined}
        rotulos
      />
      {cartao.rodape && cartao.rodape.length > 0 && (
        <p className="tbl-rodape">
          <Trechos trechos={cartao.rodape} />
        </p>
      )}
    </CaixaCartao>
  );
}
