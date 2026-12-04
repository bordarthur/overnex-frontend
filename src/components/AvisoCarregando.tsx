import { Simbolo } from './Marca';
import './AvisoCarregando.css';

/** O "Carregando…" pequeno, com o símbolo pulsando, de quando um filtro trocado ainda está chegando. */
export function AvisoCarregando({ texto, className }: { texto: string; className?: string }) {
  return (
    <span className={className ? `aviso-carregando ${className}` : 'aviso-carregando'} role="status">
      <Simbolo className="aviso-carregando-sym" />
      {texto}
    </span>
  );
}
