import { useId, useRef, type KeyboardEvent, type ReactNode } from 'react';
import type { Status } from '../../contracts/visaoGeral';
import { Explicacao } from '../Explicacao';
import { MarcaDagua } from '../MarcaDagua';
import { CaixaExplicativa } from './CaixaExplicativa';
import { cliqueEmControle, idDaCaixa, temTexto, useCaixas } from './caixas';
import { Sinal } from './Sinal';
import './CartaoGrande.css';

interface Props {
  titulo: string;
  /** colunas da grade de 12 (classe `s4` a `s12`); fora da grade dos painéis, sem ela */
  largura?: number;
  /** o "i" ao lado do título: 3 a 5 frases para quem não é da área */
  explicacaoSimples?: string | null;
  /** textos da caixa que abre ao clicar no título (subtítulo, explicação, nota), na ordem */
  textosDaCaixa?: (string | null | undefined)[];
  /** "Como o status é dado:", na caixa */
  regra?: string | null;
  /** tela do link "Ver painel →" na caixa */
  telaDestino?: string | null;
  /** só o sinal de 15 px no canto, na linha do título (sem filete) */
  status?: Status | null;
  /** legenda à direita do título (use `LegendaGrafico`); desce inteira quando não cabe */
  legenda?: ReactNode;
  /** chave à direita do título (Valor/Volume, a janela de dias) */
  controle?: ReactNode;
  /** o que vai na caixa depois dos textos (um detalhe, uma tabela) */
  naCaixa?: ReactNode;
  /** classe do cartão (`vd-…`, `rp-…`) */
  className?: string;
  /** `data-cartao`, como no mockup */
  id?: string;
  children: ReactNode;
}

/**
 * Cartão grande do padrão M3.8 (manual 5.4): título em Saira 18 com o "i" da explicação simples, legenda
 * e chave à direita (descem inteiras quando não cabem), sinal no canto quando tem status (sem filete) e a
 * marca d'água embaixo à direita. Clicar no título abre a caixa explicativa logo abaixo do cabeçalho; ao
 * passar o mouse, o título fica sublinhado. Sem texto de explicação, o título não abre caixa.
 */
export function CartaoGrande({
  titulo,
  largura,
  explicacaoSimples,
  textosDaCaixa = [],
  regra,
  telaDestino,
  status,
  legenda,
  controle,
  naCaixa,
  className = '',
  id,
  children,
}: Props) {
  const base = useId();
  const idTitulo = `${base}-titulo`;
  const caixas = useCaixas();
  const abre = temTexto(textosDaCaixa);
  const aberta = abre && caixas.aberta === base;
  const botao = useRef<HTMLSpanElement>(null);
  const alternar = () => caixas.alternar(base, botao.current);
  const tecla = (e: KeyboardEvent<HTMLSpanElement>) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    alternar();
  };
  const classes = ['card', largura ? `s${largura}` : '', 'vd-card', status ? 'vd-st' : '', className].filter(
    Boolean,
  );

  return (
    <article className={classes.join(' ')} aria-labelledby={idTitulo} data-cartao={id}>
      {/* o cabeçalho inteiro abre a caixa com o mouse; pelo teclado, o título (um botão dentro do h2) */}
      <div
        className={`vgx-gh vd-gh${abre ? ' vgx-click' : ''}${aberta ? ' vgx-on' : ''}`}
        onClick={(e) => {
          if (abre && !cliqueEmControle(e)) alternar();
        }}
      >
        <div className="vgx-gh-t">
          <h2 id={idTitulo}>
            {abre ? (
              <span
                ref={botao}
                className="vgx-gh-b vgx-click"
                role="button"
                tabIndex={0}
                aria-expanded={aberta}
                aria-controls={aberta ? idDaCaixa(base) : undefined}
                onKeyDown={tecla}
              >
                {titulo}
              </span>
            ) : (
              titulo
            )}
          </h2>
          {explicacaoSimples && <Explicacao titulo={titulo} texto={explicacaoSimples} />}
        </div>
        {(legenda || controle) && (
          <div className="vd-gh-d">
            {legenda}
            {controle}
          </div>
        )}
        {status && <Sinal status={status} />}
      </div>
      {aberta && (
        <CaixaExplicativa
          id={base}
          titulo={titulo}
          textos={textosDaCaixa}
          regra={regra}
          telaDestino={telaDestino}
          onFechar={caixas.fechar}
        >
          {naCaixa}
        </CaixaExplicativa>
      )}
      {children}
      <MarcaDagua variante="cartao" />
    </article>
  );
}

/** Frase de leitura embaixo do gráfico (manual 5.4 e 8): 14 px, até 78 caracteres, o que importa em negrito. */
export function Leitura({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <p className={`vd-leitura ${className}`.trim()}>{children}</p>;
}
