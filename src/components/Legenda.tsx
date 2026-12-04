import type { ReactNode } from 'react';

export interface ItemLegenda {
  /** a classe da marca (o quadradinho, a linha, o tracejado) */
  marca: string;
  nome: ReactNode;
  /** a key do item, quando o nome não é um texto único */
  chave?: string;
}

/** A legenda de um gráfico ou cartão: a marca de cada série e o nome dela. */
export function Legenda({ itens, className }: { itens: ItemLegenda[]; className?: string }) {
  return (
    <div className={className ? `legend ${className}` : 'legend'}>
      {itens.map((it, i) => (
        <span key={it.chave ?? (typeof it.nome === 'string' ? it.nome : i)}>
          <i className={it.marca} aria-hidden="true" />
          {it.nome}
        </span>
      ))}
    </div>
  );
}
