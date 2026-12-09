import { useState } from 'react';
import { CartaoGrande } from '../../../components/padrao/CartaoGrande';
import { Dica } from '../../../components/padrao/Dica';
import type { CartaoPesComposicao } from '../../../contracts/pessoas';
import { formatarValor } from '../../../format';

/** Faixa que leva o número dentro: só nas três cores escuras (o branco não se lê nas claras) e quando cabe. */
const CORES_COM_NUMERO = 3;
const PARTE_MINIMA_COM_NUMERO = 0.085;

interface DicaAberta {
  mes: number;
  x: number;
  y: number;
}

/**
 * "Colaboradores por setor" (mockup M3.9.5): uma coluna por mês, que é 100% da equipe do mês, dividida
 * pelos setores. O total vai em cima; passar o mouse ou tocar na coluna abre a dica com as pessoas e a
 * participação de cada setor (que vêm prontas). O front só mede a altura de cada faixa.
 */
export function Composicao({ cartao }: { cartao: CartaoPesComposicao }) {
  const { rotulos, titulos, totais, series, unidade } = cartao;
  const [dica, setDica] = useState<DicaAberta | null>(null);
  const numero = (valor: number) => formatarValor({ valor, unidade });
  const participacao = (valor: number) => formatarValor({ valor, unidade: 'pct', casas: 1 });
  const linhaDoMes = (s: (typeof series)[number], i: number) =>
    `${numero(s.valores[i] ?? 0)} · ${participacao(s.participacoes[i] ?? 0)}`;

  return (
    <CartaoGrande
      titulo={cartao.titulo}
      largura={cartao.largura}
      explicacaoSimples={cartao.explicacao}
      textosDaCaixa={[cartao.explicacao ?? cartao.subtitulo]}
      className="pes-comp"
      id={cartao.id}
    >
      {cartao.subtitulo && <p className="vgx-sub">{cartao.subtitulo}</p>}
      <div className="pes-legend">
        {series.map((s, j) => (
          <span key={s.nome}>
            <i className={`pes-cor-${j}`} aria-hidden="true" />
            {s.nome}
          </span>
        ))}
      </div>
      <div className="pes-bars">
        {rotulos.map((mes, i) => {
          const total = totais[i] ?? 0;
          const aria = `${titulos[i] ?? mes}. ${series.map((s) => `${s.nome} ${linhaDoMes(s, i)}`).join(', ')}`;
          return (
            <div key={mes} className="pes-month">
              <b>{numero(total)}</b>
              <button
                type="button"
                className="pes-bar"
                aria-label={aria}
                onPointerMove={(e) => setDica({ mes: i, x: e.clientX, y: e.clientY })}
                onPointerLeave={() => setDica(null)}
                onBlur={() => setDica(null)}
                onFocus={(e) => {
                  const r = e.currentTarget.getBoundingClientRect();
                  setDica({ mes: i, x: r.right, y: r.top + 80 });
                }}
              >
                {series.map((s, j) => {
                  const valor = s.valores[i] ?? 0;
                  // só geometria: a altura da faixa é a parte dela na coluna
                  const parte = total > 0 ? valor / total : 0;
                  return (
                    <span key={s.nome} className={`pes-cor-${j}`} style={{ height: `${parte * 100}%` }}>
                      {j < CORES_COM_NUMERO && parte > PARTE_MINIMA_COM_NUMERO ? numero(valor) : ''}
                    </span>
                  );
                })}
              </button>
              <small>{mes}</small>
            </div>
          );
        })}
      </div>
      <Dica
        aberta={dica != null}
        x={dica?.x ?? 0}
        y={dica?.y ?? 0}
        titulo={dica ? (titulos[dica.mes] ?? '') : ''}
        linhas={
          dica
            ? series.map((s, j) => ({
                rotulo: s.nome,
                valor: linhaDoMes(s, dica.mes),
                classe: `pes-cor-${j}`,
              }))
            : []
        }
      />
    </CartaoGrande>
  );
}
