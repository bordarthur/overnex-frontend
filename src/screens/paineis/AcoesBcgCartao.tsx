import { IconeQuadrante } from '../../components/IconeQuadrante';
import type { CartaoAcoesBcg } from '../../contracts/painel';
import { formatarExibicao } from '../../format';
import { STATUS } from '../../theme/status';
import { CaixaCartao } from './CaixaCartao';
import { useMudarFiltro } from './consultaPainel';
import './Bcg.css';

// o filtro da tela que cada item troca (o id do quadrante é o id da opção dele)
const FILTRO_CLASSE = 'classe';

/**
 * O que fazer em cada quadrante: clicar num item filtra a tela pela Classe BCG dele (a matriz fica com
 * os produtos da classe); clicar de novo no item escolhido, ou em "Ver todos os quadrantes", volta a
 * todas. Com um escolhido, os outros ficam apagados (mockup M3.2.0).
 */
export function AcoesBcgCartao({ cartao }: { cartao: CartaoAcoesBcg }) {
  const mudarFiltro = useMudarFiltro();
  const comEscolha = cartao.itens.some((i) => i.selecionado);
  return (
    <CaixaCartao cartao={cartao}>
      <div className={comEscolha ? 'es-quads com-escolha' : 'es-quads'}>
        {cartao.itens.map((item) => (
          <button
            key={item.quadrante}
            type="button"
            className={`es-q q-${item.quadrante}`}
            aria-pressed={item.selecionado}
            onClick={() => mudarFiltro(FILTRO_CLASSE, item.selecionado ? null : item.quadrante)}
          >
            <span className="qic">
              <IconeQuadrante quadrante={item.quadrante} tamanho={20} />
            </span>
            <span className="qt">
              <b>{item.rotulo}</b>
              <em>{item.nota}</em>
            </span>
            <span className="qa">{item.acao}</span>
            <span className="qnums">
              {item.numeros.map((n) => (
                <span key={n.rotulo}>
                  <b className={n.status ? `t-${STATUS[n.status].classe}` : undefined}>
                    {formatarExibicao(n.valor)}
                  </b>
                  {n.rotulo}
                </span>
              ))}
            </span>
          </button>
        ))}
      </div>
      {comEscolha && (
        <button type="button" className="link es-q-todos" onClick={() => mudarFiltro(FILTRO_CLASSE, null)}>
          Ver todos os quadrantes
        </button>
      )}
    </CaixaCartao>
  );
}
