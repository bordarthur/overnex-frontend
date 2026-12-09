import type { CSSProperties, ReactNode } from 'react';
import './BlocosLadoALado.css';

interface PropsBlocos {
  /**
   * proporção das colunas, como `grid-template-columns` (padrão: duas iguais). Vai pela variável CSS
   * `--blocos-cols`, nunca direto no estilo (manual 9).
   */
  colunas?: string;
  className?: string;
  children: ReactNode;
}

/**
 * Blocos lado a lado num cartão grande (manual 5.4): divididos por um filete vertical fino e travados linha
 * a linha (`grid-template-rows: subgrid`: título · gráfico · leitura), então a base dos gráficos fica na
 * mesma linha mesmo quando um título quebra. Abaixo de 1100 px, empilham com um filete horizontal.
 * Cada filho é um `Bloco`.
 */
export function BlocosLadoALado({ colunas, className = '', children }: PropsBlocos) {
  return (
    <div
      className={`vd-om-b ${className}`.trim()}
      style={colunas ? ({ '--blocos-cols': colunas } as CSSProperties) : undefined}
    >
      {children}
    </div>
  );
}

interface PropsBloco {
  /** título do bloco (Poppins 600 16) */
  titulo: ReactNode;
  /** linha de apoio à direita do título ("R$ mi", "% da meta até a data") */
  apoio?: ReactNode;
  /** o gráfico (dê a ele a mesma altura nos dois blocos) */
  children: ReactNode;
  /** a frase de leitura embaixo (use `Trechos`) */
  leitura?: ReactNode;
  className?: string;
}

/** Um bloco de `BlocosLadoALado`: título, gráfico e leitura, cada um numa linha do subgrid. */
export function Bloco({ titulo, apoio, children, leitura, className = '' }: PropsBloco) {
  return (
    <div className={`vd-om-p ${className}`.trim()}>
      <div className="vd-om-h">
        <span className="vd-om-l">{titulo}</span>
        {apoio && <span className="vd-om-s">{apoio}</span>}
      </div>
      {children}
      {/* sem leitura, a linha fica vazia: o subgrid continua com três linhas nos dois blocos */}
      {leitura ? <p className="vd-leitura">{leitura}</p> : <span />}
    </div>
  );
}
