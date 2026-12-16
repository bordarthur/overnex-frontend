import { textoMais, textoMenos } from './usePrimeiros';
import './VerMais.css';

interface PropsVerMais {
  // quantos ficam de fora com a lista fechada (usePrimeiros); 0: sem botão
  escondidos: number;
  todos: boolean;
  onAlternar: () => void;
  // quantos são ao todo (os primeiros + os escondidos)
  total: number;
  // textos da API, quando ela manda; sem eles, os do manual M3.8 (5.15 e 5.20): "Ver todos os N" e
  // "Ver só os N primeiros"
  rotuloMais?: string | null;
  rotuloMenos?: string | null;
  // outro estilo no lugar do link (o do padrão M3.8, "rp-mais")
  className?: string;
}

/** O botão embaixo da lista cortada: "Ver todos os 23" abre o resto, "Ver só os 10 primeiros" volta. */
export function VerMais({
  escondidos,
  total,
  todos,
  onAlternar,
  rotuloMais,
  rotuloMenos,
  className,
}: PropsVerMais) {
  if (escondidos <= 0) return null;
  return (
    <button type="button" className={className ?? 'link ver-mais'} aria-expanded={todos} onClick={onAlternar}>
      {todos ? (rotuloMenos ?? textoMenos(total - escondidos)) : (rotuloMais ?? textoMais(total))}
    </button>
  );
}
