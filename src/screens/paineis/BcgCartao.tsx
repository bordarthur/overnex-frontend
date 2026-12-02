import { useCallback, useRef, useState } from 'react';
import { MatrizBcg } from '../../charts/MatrizBcg';
import type { CartaoBcg } from '../../contracts/painel';
import { CaixaCartao } from './CaixaCartao';
import './Bcg.css';

/**
 * Matriz BCG do Estoque: as famílias e, com o clique numa delas (na bolha ou no botão dela embaixo),
 * os produtos dela no mesmo gráfico, com a trilha para voltar. A família aberta continua aberta quando
 * os filtros mudam, se ela ainda vier na resposta. Com a Classe BCG, a API manda os produtos da classe
 * direto, e nada abre.
 */
export function BcgCartao({ cartao }: { cartao: CartaoBcg }) {
  const [aberta, setAberta] = useState<string | null>(null);
  const familias = cartao.pontos.filter((p) => p.produtos && p.produtos.length > 0);
  const familia = aberta ? familias.find((p) => p.id === aberta) : undefined;
  // ao abrir uma família, o foco vai para o "voltar" quando ele aparece (a bolha clicada some)
  const focarVoltar = useRef(false);
  const voltar = useCallback((botao: HTMLButtonElement | null) => {
    if (botao && focarVoltar.current) {
      botao.focus();
      focarVoltar.current = false;
    }
  }, []);

  return (
    <CaixaCartao
      cartao={familia?.subtituloAberto ? { ...cartao, subtitulo: familia.subtituloAberto } : cartao}
    >
      <p className="bcg-trilha">
        {familia ? (
          <>
            <button ref={voltar} type="button" className="link" onClick={() => setAberta(null)}>
              {cartao.rotuloVoltar}
            </button>
            <span aria-hidden="true">›</span>
            <b>{familia.trilha ?? familia.nome}</b>
          </>
        ) : (
          cartao.trilha
        )}
      </p>
      <MatrizBcg
        cartao={cartao}
        pontos={familia?.produtos ?? cartao.pontos}
        onAbrir={
          familia || familias.length === 0
            ? undefined
            : (p) => {
                focarVoltar.current = true;
                setAberta(p.id);
              }
        }
        aria={familia ? `${cartao.titulo}: produtos de ${familia.nome}` : cartao.titulo}
      />
      <div className="legend bcg-leg">
        {cartao.quadrantes.map((q) => (
          <span key={q.id}>
            <i className={`qd q-${q.id}`} aria-hidden="true" />
            {q.rotulo}
          </span>
        ))}
      </div>
      {familias.length > 0 && (
        <div className="bcg-familias" role="group" aria-label="Abrir uma família">
          <span className="bcg-familias-r" aria-hidden="true">
            Abrir família
          </span>
          {familias.map((p) => (
            <button
              key={p.id}
              type="button"
              className="bcg-chip"
              aria-pressed={p.id === familia?.id}
              onClick={() => setAberta(p.id === familia?.id ? null : p.id)}
            >
              <i className={`qd q-${p.quadrante}`} aria-hidden="true" />
              {p.nome}
            </button>
          ))}
        </div>
      )}
    </CaixaCartao>
  );
}
