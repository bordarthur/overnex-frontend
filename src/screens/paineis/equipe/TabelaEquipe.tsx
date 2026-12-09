import { Leitura } from '../../../components/padrao/CartaoGrande';
import { Trechos } from '../../../components/Trechos';
import type { CartaoTabela } from '../../../contracts/painel';
import { LinkParaTela } from '../LinkParaTela';
import { Grade } from '../TabelaCartao';
import { MolduraEquipe } from './MolduraEquipe';

/**
 * Tabela da Equipe (atingimento mês a mês) no cartão grande. A grade é a de sempre (ordem, busca,
 * filtros); no celular, cada linha vira um cartão com o rótulo da coluna em cima de cada valor.
 */
export function TabelaEquipe({ cartao }: { cartao: CartaoTabela }) {
  return (
    <MolduraEquipe cartao={cartao} controle={cartao.link && <LinkParaTela link={cartao.link} />}>
      <div className="eq-tabela">
        <Grade
          tabela={cartao}
          cartao={cartao}
          aviso={cartao.vazio ?? 'Nada para mostrar com esses filtros.'}
          limite={cartao.limite ?? undefined}
          rotulos
        />
      </div>
      {cartao.rodape && cartao.rodape.length > 0 && (
        <Leitura>
          <Trechos trechos={cartao.rodape} />
        </Leitura>
      )}
    </MolduraEquipe>
  );
}
