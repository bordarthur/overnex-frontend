import { useState } from 'react';
import { Grafico } from '../../../charts/Grafico';
import { Segmentado } from '../../../components/Segmentado';
import { Trechos } from '../../../components/Trechos';
import type { CartaoMesAMes } from '../../../contracts/resultado';
import { CaixaCartao } from '../CaixaCartao';
import '../GraficosCartao.css';

// em três colunas os gráficos são miniaturas, como no cartão `graficos` de sempre
const ALTURA_EM_TRES = 160;

/**
 * "Resultado mês a mês contra o orçado" no padrão M3.8: embaixo do cabeçalho, a legenda à esquerda e a
 * chave de cores à direita ("Azul e laranja" ou "Cinza e vermelho"; só muda o desenho). Depois, os
 * gráficos mês a mês e a leitura rápida (a `chamada`).
 */
export function MesAMes({ cartao }: { cartao: CartaoMesAMes }) {
  const { paletas, legenda = [] } = cartao;
  const [escolhida, setEscolhida] = useState<string | null>(null);
  const paleta = paletas.find((p) => p.id === escolhida) ?? paletas[0];
  const tres = cartao.colunas === 3;
  const varios = cartao.graficos.length > 1;
  return (
    <CaixaCartao cartao={{ ...cartao, legenda: undefined }}>
      <div className={`res-cores-${paleta?.id ?? 'azul-laranja'}`}>
        {(legenda.length > 0 || paletas.length > 1) && (
          <div className="res-paleta">
            {legenda.length > 0 && (
              <div className="res-legenda">
                {legenda.map((l) => (
                  <span key={l.nome}>
                    <i className={l.marca} aria-hidden="true" />
                    {l.nome}
                  </span>
                ))}
              </div>
            )}
            {paleta && paletas.length > 1 && (
              <Segmentado
                rotulo={cartao.rotuloPaletas ?? 'Cores do gráfico'}
                opcoes={paletas.map((p) => ({ id: p.id, rotulo: p.rotulo }))}
                valor={paleta.id}
                onMudar={setEscolhida}
              />
            )}
          </div>
        )}
        <div className={varios ? `sm-grid${tres ? ' tres' : ''}` : undefined}>
          {cartao.graficos.map((g, i) => (
            <div key={i} className="sm">
              {g.titulo && <h3>{g.titulo}</h3>}
              <Grafico
                grafico={g.grafico}
                aria={[cartao.titulo, g.titulo].filter(Boolean).join(': ')}
                altura={tres ? ALTURA_EM_TRES : undefined}
              />
              {g.nota && <p className="note sm-nota">{g.nota}</p>}
            </div>
          ))}
        </div>
      </div>
      {cartao.rodape && cartao.rodape.length > 0 && (
        <p className="note">
          <Trechos trechos={cartao.rodape} />
        </p>
      )}
    </CaixaCartao>
  );
}
