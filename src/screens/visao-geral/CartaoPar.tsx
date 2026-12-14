import { useId, type CSSProperties, type ReactNode } from 'react';
import { Explicacao } from '../../components/Explicacao';
import { MarcaDagua } from '../../components/MarcaDagua';
import { CaixaExplicativa } from '../../components/padrao/CaixaExplicativa';
import { propsClicavel, useCaixas } from '../../components/padrao/caixas';
import { ItemLegenda, LegendaGrafico } from '../../components/padrao/LegendaGrafico';
import { classeDoStatus } from '../../components/padrao/status';
import type { BlocoPar, CartaoVgxPar } from '../../contracts/visaoGeralNovo';
import { ComprasMes, RealIdeal, Saude, Sugestao } from './BlocosPar';

/** Legenda de cada bloco: só o que está desenhado (manual 6.5). */
function legendaDo(b: BlocoPar): ReactNode {
  switch (b.tipo) {
    case 'real-ideal': {
      const presentes = new Set(b.linhas.map((l) => l.status));
      const nomes = [
        ['saudavel', b.legenda.saudavel],
        ['atencao', b.legenda.atencao],
        ['critico', b.legenda.critico],
      ] as const;
      return (
        <>
          {nomes
            .filter(([st, nome]) => nome && presentes.has(st))
            .map(([st, nome]) => (
              <ItemLegenda key={st} marca={classeDoStatus(st)} nome={nome} />
            ))}
          <ItemLegenda marca="ideal" nome={b.legenda.ideal} />
        </>
      );
    }
    case 'compras-mes':
      return (
        <>
          {/* dentro da mediana, em azul (azul e laranja, 11/12/2026) */}
          <ItemLegenda marca="warn" nome={b.legenda.comprado} />
          {b.acima.some(Boolean) && <ItemLegenda marca="ok" nome={b.legenda.acima} />}
          <ItemLegenda marca="orc" nome={b.legenda.orcado} />
          {b.parcial && b.projetado != null && <ItemLegenda marca="fut-n" nome={b.legenda.projecao} />}
        </>
      );
    default:
      return null;
  }
}

function Desenho({ b, telaDestino }: { b: BlocoPar; telaDestino?: string | null }) {
  switch (b.tipo) {
    case 'real-ideal':
      return <RealIdeal b={b} />;
    case 'saude':
      return <Saude b={b} />;
    case 'compras-mes':
      return <ComprasMes b={b} />;
    case 'sugestao':
      return <Sugestao b={b} telaDestino={telaDestino} />;
  }
}

/** Um bloco do par: o título (abre a caixa logo abaixo dele), o "i", a legenda e o desenho. */
function Bloco({ b, telaDestino }: { b: BlocoPar; telaDestino?: string | null }) {
  const id = useId();
  const caixas = useCaixas();
  const { className, ...clicavel } = propsClicavel(caixas, id);
  const legenda = legendaDo(b);
  return (
    <div className={`vgx-gb vgx-par-b ${b.tipo}`}>
      <div className={`vgx-gh ${className}`} {...clicavel}>
        <div className="vgx-gh-t">
          <h4>{b.titulo}</h4>
          {b.explicacaoSimples && <Explicacao titulo={b.titulo} texto={b.explicacaoSimples} />}
        </div>
        {legenda && <LegendaGrafico>{legenda}</LegendaGrafico>}
      </div>
      {caixas.aberta === id && (
        <CaixaExplicativa
          id={id}
          titulo={b.titulo}
          textos={[b.explicacao]}
          telaDestino={telaDestino}
          onFechar={caixas.fechar}
        />
      )}
      <Desenho b={b} telaDestino={telaDestino} />
    </div>
  );
}

/**
 * Dois blocos lado a lado num cartão grande (`vgx-par`, Estoque e Compras do módulo Distribuidora),
 * divididos pelo filete vertical. A proporção vem da API e vai pela variável `--vgx-par-cols` (no celular,
 * os blocos empilham). Com um bloco só (a API não manda o que não tem dado), ele ocupa a largura toda.
 */
export function CartaoPar({ cartao }: { cartao: CartaoVgxPar }) {
  const um = cartao.blocos.length < 2;
  return (
    <article
      className={um ? 'card vgx-par um' : 'card vgx-par'}
      aria-label={cartao.titulo}
      data-cartao={cartao.id}
      style={cartao.proporcao && !um ? ({ '--vgx-par-cols': cartao.proporcao } as CSSProperties) : undefined}
    >
      {cartao.blocos.map((b) => (
        <Bloco key={`${b.tipo}-${b.titulo}`} b={b} telaDestino={cartao.telaDestino} />
      ))}
      <MarcaDagua variante="cartao" />
    </article>
  );
}
