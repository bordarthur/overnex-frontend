import type { ReactNode } from 'react';
import { CartaoGrande, Leitura } from '../../../components/padrao/CartaoGrande';
import { Legenda } from '../../../components/Legenda';
import { Trechos } from '../../../components/Trechos';
import type { CartaoBase } from '../../../contracts/painel';
import './Equipe.css';

interface Props {
  cartao: Pick<
    CartaoBase,
    'id' | 'titulo' | 'subtitulo' | 'explicacao' | 'status' | 'legenda' | 'chamada' | 'nota'
  >;
  /** chave à direita do título (os grupos de colunas dos indicadores) */
  controle?: ReactNode;
  children: ReactNode;
}

/**
 * Cartão grande da Equipe comercial (mockup M3.11.4): o "i" é o subtítulo, que também fica escrito embaixo
 * do título; a caixa do título mostra a explicação. A legenda (o farol das células dos indicadores) vem
 * pronta da API. A chamada e a nota viram frases de leitura no fim.
 */
export function MolduraEquipe({ cartao, controle, children }: Props) {
  return (
    <CartaoGrande
      titulo={cartao.titulo}
      explicacaoSimples={cartao.subtitulo}
      textosDaCaixa={[cartao.explicacao]}
      status={cartao.status}
      legenda={cartao.legenda && cartao.legenda.length > 0 && <Legenda itens={cartao.legenda} />}
      controle={controle}
      id={cartao.id}
      className="eq-card"
    >
      {cartao.subtitulo && <p className="eq-sub">{cartao.subtitulo}</p>}
      <div className="eq-corpo">
        {children}
        {cartao.chamada && (
          <Leitura>
            <Trechos trechos={cartao.chamada.texto} />
          </Leitura>
        )}
        {cartao.nota && <Leitura>{cartao.nota}</Leitura>}
      </div>
    </CartaoGrande>
  );
}
