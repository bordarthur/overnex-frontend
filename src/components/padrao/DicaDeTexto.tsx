import { useState, type FocusEvent, type MouseEvent } from 'react';
import { Tooltip } from '../Tooltip';
import './Dica.css';

interface Aberta {
  texto: string;
  x: number;
  y: number;
}

/**
 * Dica de uma linha só, com o texto pronto (as barras do Fluxo de caixa): abre ao passar o mouse e ao
 * focar pelo teclado. `alvo(texto)` vai no elemento (focável, com o texto no `aria-label`); `dica` é o
 * balão, para pôr uma vez no componente.
 */
export function useDicaDeTexto() {
  const [aberta, setAberta] = useState<Aberta | null>(null);
  const fechar = () => setAberta(null);
  const alvo = (texto: string | null | undefined) =>
    texto
      ? {
          tabIndex: 0,
          'aria-label': texto,
          onMouseMove: (e: MouseEvent<HTMLElement>) => setAberta({ texto, x: e.clientX, y: e.clientY }),
          onMouseLeave: fechar,
          onFocus: (e: FocusEvent<HTMLElement>) => {
            const r = e.currentTarget.getBoundingClientRect();
            setAberta({ texto, x: r.left + r.width / 2, y: r.top });
          },
          onBlur: fechar,
        }
      : {};
  const dica = (
    <Tooltip aberto={aberta != null} x={aberta?.x ?? 0} y={aberta?.y ?? 0} className="vgx-dica">
      {aberta?.texto}
    </Tooltip>
  );
  return { alvo, dica };
}
