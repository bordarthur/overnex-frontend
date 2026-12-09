import type { CSSProperties } from 'react';
import { useDicaDeTexto } from '../../../components/padrao/DicaDeTexto';
import type { CartaoPonte } from '../../../contracts/fluxoCaixa';
import { formatarMoeda, formatarValor } from '../../../format';
import { CaixaCartao } from '../CaixaCartao';

/**
 * "Do saldo inicial ao saldo final" (mockup M3.9.2, `fc-ponte`): um passo por linha, com o nome e o valor
 * cheio à esquerda e a barra de `de` a `ate` à direita, ligada à seguinte por um fio tracejado. A escala
 * começa no `piso` (só geometria); o saldo final fica abaixo de um filete.
 */
export function Ponte({ cartao }: { cartao: CartaoPonte }) {
  const { passos, unidade } = cartao;
  const { alvo, dica } = useDicaDeTexto();
  const piso = cartao.piso ?? 0;
  const max = Math.max(...passos.map((p) => Math.max(p.de, p.ate)), piso + 1);
  const pos = (v: number) => (100 * (Math.max(v, piso) - piso)) / (max - piso);
  const cheio = (v: number) =>
    unidade === 'brl' ? formatarMoeda(v, { compacto: false }) : formatarValor({ valor: v, unidade });
  return (
    <CaixaCartao cartao={cartao}>
      <ol className="fc-ponte">
        {passos.map((p) => {
          const esquerda = pos(Math.min(p.de, p.ate));
          const texto = p.estilo === 'total' ? cheio(p.ate) : `${cheio(p.de)} → ${cheio(p.ate)}`;
          return (
            <li
              key={p.rotulo}
              className={p.estilo === 'total' ? 'total' : undefined}
              {...alvo(`${p.rotulo}: ${texto}`)}
            >
              <div className="fc-passo">
                <span>{p.rotulo}</span>
                <b>{cheio(p.valor)}</b>
              </div>
              <div
                className="fc-escala"
                style={{ '--fim': `${pos(p.ate)}%` } as CSSProperties}
                aria-hidden="true"
              >
                <i
                  className={p.estilo}
                  style={{ left: `${esquerda}%`, width: `${pos(Math.max(p.de, p.ate)) - esquerda}%` }}
                />
              </div>
            </li>
          );
        })}
      </ol>
      {dica}
    </CaixaCartao>
  );
}
