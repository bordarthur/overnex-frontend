import { useState } from 'react';
import { Grafico } from '../../../charts/Grafico';
import { Leitura } from '../../../components/padrao/CartaoGrande';
import { Segmentado } from '../../../components/Segmentado';
import { Trechos } from '../../../components/Trechos';
import type { CartaoGraficos } from '../../../contracts/painel';
import { MolduraEquipe } from './MolduraEquipe';
import '../GraficosCartao.css';

/** Os gráficos da Equipe (rampa, mapa de produtividade) no cartão grande, com os gráficos de `src/charts/`. */
export function GraficosEquipe({ cartao }: { cartao: CartaoGraficos }) {
  const { visoes = [] } = cartao;
  const [escolhida, setEscolhida] = useState<string | null>(null);
  const visao = visoes.find((v) => v.id === escolhida) ?? visoes[0];
  const graficos = visao ? visao.graficos : cartao.graficos;
  const varios = graficos.length > 1;
  return (
    <MolduraEquipe
      cartao={cartao}
      controle={
        visao &&
        visoes.length > 1 && (
          <Segmentado
            rotulo={cartao.rotuloVisoes ?? 'Visão'}
            opcoes={visoes.map((v) => ({ id: v.id, rotulo: v.rotulo }))}
            valor={visao.id}
            onMudar={setEscolhida}
          />
        )
      }
    >
      <div className={varios ? `sm-grid${cartao.colunas === 3 ? ' tres' : ''}` : undefined}>
        {graficos.map((g, i) => (
          <div key={i} className="sm">
            {g.titulo && <h3>{g.titulo}</h3>}
            <Grafico
              grafico={g.grafico}
              aria={[cartao.titulo, visao?.rotulo, g.titulo].filter(Boolean).join(': ')}
            />
            {g.nota && <p className="note sm-nota">{g.nota}</p>}
          </div>
        ))}
      </div>
      {visao?.nota && (
        <Leitura>
          <Trechos trechos={visao.nota} />
        </Leitura>
      )}
      {cartao.rodape && cartao.rodape.length > 0 && (
        <Leitura>
          <Trechos trechos={cartao.rodape} />
        </Leitura>
      )}
    </MolduraEquipe>
  );
}
