import type { CSSProperties } from 'react';
import type { Cartao } from '../../../contracts/painel';
import { CartaoPainel } from '../CartaoPainel';
import type { PropsCartoesTela } from '../CartoesDaTela';
import { DestaquesMes } from './DestaquesMes';
import { GraficosEquipe } from './GraficosEquipe';
import { IndicadoresEquipe } from './IndicadoresEquipe';
import { linhasDaTela } from './pares';
import { RankingEquipe } from './RankingEquipe';
import { TabelaEquipe } from './TabelaEquipe';
import './Equipe.css';

/** Um cartão da Equipe no padrão M3.8 (mockup M3.11.4); o que não tem versão nova fica como sempre. */
function CartaoEquipe({ cartao }: { cartao: Cartao }) {
  switch (cartao.tipo) {
    case 'eq-destaques':
      return <DestaquesMes cartao={cartao} />;
    case 'eq-indicadores':
      return <IndicadoresEquipe cartao={cartao} />;
    case 'contra-meta':
      if (cartao.layout === 'ranking') return <RankingEquipe cartao={cartao} />;
      break;
    case 'graficos':
      return <GraficosEquipe cartao={cartao} />;
    case 'tabela':
      if (!cartao.nomes) return <TabelaEquipe cartao={cartao} />;
      break;
  }
  return <CartaoPainel cartao={cartao} />;
}

/**
 * Cartões da Equipe comercial no padrão M3.8: um embaixo do outro, na ordem da API; dois seguidos que
 * somam 12 colunas ficam lado a lado, na proporção das larguras (empilham em contêiner estreito).
 */
export function CartoesEquipe({ cartoes }: PropsCartoesTela) {
  return (
    <div className="eq-painel">
      {linhasDaTela(cartoes).map((l) =>
        l.par ? (
          <div
            key={`${l.cartoes[0].id}+${l.cartoes[1].id}`}
            className="eq-par"
            style={
              {
                '--eq-cols': `minmax(0, ${l.cartoes[0].largura}fr) minmax(0, ${l.cartoes[1].largura}fr)`,
              } as CSSProperties
            }
          >
            <CartaoEquipe cartao={l.cartoes[0]} />
            <CartaoEquipe cartao={l.cartoes[1]} />
          </div>
        ) : (
          <CartaoEquipe key={l.cartao.id} cartao={l.cartao} />
        ),
      )}
    </div>
  );
}
