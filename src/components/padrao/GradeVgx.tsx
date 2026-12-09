import { useId, useLayoutEffect, useRef, type ReactNode } from 'react';
import type { ItemVgx } from '../../contracts/padrao';
import { useLargura } from '../../charts/useLargura';
import { colunasDaGrade } from '../grade';
import { CaixaExplicativa } from './CaixaExplicativa';
import { propsClicavel, temTexto, useCaixas } from './caixas';
import { CartaoVgx } from './CartaoVgx';

interface Props {
  itens: ItemVgx[];
  /** colunas da grade (n-1 a n-5); sem ela, pela quantidade (5 = 3 + 2, como os KPIs) */
  colunas?: number;
  /** classe a mais na grade (`vd-topo` no topo dos painéis) */
  className?: string;
  /** altura do minigráfico de cada cartão */
  alto?: number;
  /** peça do cartão entre a linha curta e o minigráfico (o acelerador da Visão geral) */
  extra?: (item: ItemVgx, i: number) => ReactNode;
  /** o que vai na caixa depois do gráfico ampliado (a chave Mês/Acumulado dos indicadores) */
  naCaixa?: (item: ItemVgx, i: number) => ReactNode;
  /** textos da caixa; sem ela, só a `explicacao` do item */
  textosDaCaixa?: (item: ItemVgx, i: number) => (string | null | undefined)[];
}

/**
 * Linha de cartões pequenos do padrão M3.8 (o topo dos painéis e os kpis da Visão geral). Clicar num
 * cartão abre a caixa explicativa logo abaixo da linha dele, na largura toda; uma aberta por vez na tela.
 */
export function GradeVgx({ itens, colunas, className = '', alto, extra, naCaixa, textosDaCaixa }: Props) {
  const base = useId();
  const caixas = useCaixas();
  const [refGrade, largura] = useLargura<HTMLDivElement>();
  const refCaixa = useRef<HTMLDivElement>(null);
  const idDo = (i: number) => `${base}-${i}`;
  const textosDo = (item: ItemVgx, i: number) => (textosDaCaixa ? textosDaCaixa(item, i) : [item.explicacao]);
  const indiceAberto = itens.findIndex((_, i) => caixas.aberta === idDo(i));
  const aberto = indiceAberto >= 0 ? itens[indiceAberto] : undefined;

  // a caixa entra na linha logo abaixo da do cartão: conta as colunas que a grade tem agora (mudam com a
  // largura da tela) e põe a caixa na linha seguinte; os cartões das linhas de baixo descem uma linha
  useLayoutEffect(() => {
    const grade = refGrade.current;
    const caixa = refCaixa.current;
    if (!grade || !caixa || indiceAberto < 0) return;
    const n = getComputedStyle(grade).gridTemplateColumns.split(' ').filter(Boolean).length;
    if (n > 0) caixa.style.setProperty('--cx-linha', String(Math.floor(indiceAberto / n) + 2));
    else caixa.style.removeProperty('--cx-linha');
  }, [refGrade, indiceAberto, largura]);

  return (
    <div
      ref={refGrade}
      className={`vgx-grid n-${colunas ?? colunasDaGrade(itens.length)} ${className}`.trim()}
    >
      {itens.map((item, i) => {
        // sem texto de explicação, o cartão não abre a caixa
        const { className: classeClique, ...clicavel } = temTexto(textosDo(item, i))
          ? propsClicavel(caixas, idDo(i))
          : { className: '' };
        return (
          <CartaoVgx
            key={`${i}-${item.rotulo}`}
            item={item}
            alto={alto}
            extra={extra?.(item, i)}
            className={classeClique}
            {...clicavel}
          />
        );
      })}
      {aberto && (
        <CaixaExplicativa
          key={indiceAberto}
          ref={refCaixa}
          id={idDo(indiceAberto)}
          titulo={aberto.rotulo}
          textos={textosDo(aberto, indiceAberto)}
          tendencia={aberto.progresso ? null : aberto.tendencia}
          status={aberto.status}
          regra={aberto.regra}
          telaDestino={aberto.telaDestino}
          onFechar={caixas.fechar}
        >
          {naCaixa?.(aberto, indiceAberto)}
        </CaixaExplicativa>
      )}
    </div>
  );
}
