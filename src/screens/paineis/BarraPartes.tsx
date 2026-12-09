import { useState, type PointerEvent, type SyntheticEvent } from 'react';
import { Tooltip } from '../../components/Tooltip';
import { Trechos } from '../../components/Trechos';
import type { CartaoBarraPartes } from '../../contracts/painel';
import { STATUS } from '../../theme/status';
import { CaixaCartao } from './CaixaCartao';
import './BarraPartes.css';

interface DicaAberta {
  texto: string;
  x: number;
  y: number;
}

/**
 * Uma barra dividida em partes (equilíbrio e folga), com a escala embaixo e o texto que explica. A parte
 * com `dica` mostra o texto pronto da API ao passar o mouse, ao tocar ou com o foco do teclado.
 */
export function BarraPartes({ cartao }: { cartao: CartaoBarraPartes }) {
  const [dica, setDica] = useState<DicaAberta | null>(null);
  const noPonteiro = (texto: string) => (e: PointerEvent<HTMLSpanElement>) =>
    setDica({ texto, x: e.clientX, y: e.clientY });
  const naParte = (texto: string) => (e: SyntheticEvent<HTMLSpanElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setDica({ texto, x: r.left, y: r.bottom });
  };
  return (
    <CaixaCartao cartao={cartao}>
      <div className="bp-bar">
        {cartao.partes.map((p) => (
          <span
            key={p.rotulo}
            className={p.estilo === 'serie-clara' ? 'bp-clara' : `bp-${STATUS[p.estilo].classe}`}
            style={{ width: `${p.proporcao * 100}%` }}
            {...(p.dica && {
              tabIndex: 0,
              'aria-label': p.dica,
              onPointerMove: noPonteiro(p.dica),
              onPointerLeave: () => setDica(null),
              onClick: naParte(p.dica),
              onFocus: naParte(p.dica),
              onBlur: () => setDica(null),
            })}
          >
            {p.rotulo}
          </span>
        ))}
      </div>
      {cartao.partes.some((p) => p.dica) && (
        <Tooltip aberto={dica != null} x={dica?.x ?? 0} y={dica?.y ?? 0}>
          <b>{dica?.texto}</b>
        </Tooltip>
      )}
      <div className="bp-escala">
        <span>{cartao.escala.inicio}</span>
        <span>{cartao.escala.fim}</span>
      </div>
      {cartao.texto && (
        <p className="bp-texto">
          <Trechos trechos={cartao.texto} />
        </p>
      )}
    </CaixaCartao>
  );
}
