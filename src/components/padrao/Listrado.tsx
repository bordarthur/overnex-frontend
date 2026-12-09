import './Grafico.css';
import './Listrado.css';
import type { TipoListrado } from './idListrado';

/**
 * Padrão SVG do listrado (manual 6.3: o que ainda não aconteceu): só as linhas a 45°, 1,1 px, na cor, sem
 * fundo. Ponha dentro do `<svg>` e pinte a barra com `fill: url(#id)` (no `style`, para ganhar da classe)
 * e a classe `vgx-lst-c <tipo>` para o contorno de 1 px a 55%.
 */
export function PadraoListrado({ id, tipo }: { id: string; tipo: TipoListrado }) {
  return (
    <defs>
      <pattern id={id} patternUnits="userSpaceOnUse" width={6} height={6} patternTransform="rotate(45)">
        <line className={`vgx-lst ${tipo}`} x1={1.5} y1={0} x2={1.5} y2={6} />
      </pattern>
    </defs>
  );
}

/**
 * Peça HTML listrada (legenda, cartão, régua): linhas finas na cor, sem fundo, com o contorno de 1 px a
 * 55% (manual 6.3). `fina`: 1,2 px a cada 4 px (peças pequenas); sem ela, 1,5 px a cada 6 px (régua).
 */
export function Listrado({
  tipo,
  fina = true,
  className = '',
}: {
  tipo: TipoListrado;
  fina?: boolean;
  className?: string;
}) {
  return (
    <i className={`vgx-listrado ${tipo}${fina ? ' fina' : ''} ${className}`.trim()} aria-hidden="true" />
  );
}
