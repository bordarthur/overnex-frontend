import type { Status } from '../../contracts/visaoGeral';
import { STATUS } from '../../theme/status';
import './Sinal.css';

/**
 * Sinal de status do padrão M3.8 (manual 5.5): só a forma, sem círculo em volta e sem texto ao lado.
 * Bola (saudável, azul), losango (atenção, laranja) e quadrado (crítico, vermelho). `canto`: 15 px, no
 * canto de cima à direita do cartão, da linha de números e do cartão grande; `texto`: 10 px, antes de um
 * texto (motivo, chance, legenda). O nome do status fica para o leitor de tela e na dica do mouse.
 */
export function Sinal({ status, tamanho = 'canto' }: { status: Status; tamanho?: 'canto' | 'texto' }) {
  const { classe, rotulo } = STATUS[status];
  return (
    <span
      className={`vgx-t-st t-${classe}${tamanho === 'texto' ? ' texto' : ''}`}
      role="img"
      aria-label={rotulo}
      title={rotulo}
    >
      <FormaStatus status={status} />
    </span>
  );
}

/** O desenho de cada status, em SVG 10 × 10 (manual 5.5). O losango substituiu o triângulo. */
export function FormaStatus({ status }: { status: Status }) {
  return (
    <svg viewBox="0 0 10 10" aria-hidden="true" focusable="false">
      {status === 'saudavel' && <circle cx="5" cy="5" r="4.5" fill="currentColor" />}
      {status === 'atencao' && <path d="M5 .2L9.8 5 5 9.8 .2 5z" fill="currentColor" />}
      {status === 'critico' && <rect x=".8" y=".8" width="8.4" height="8.4" rx="1" fill="currentColor" />}
    </svg>
  );
}
