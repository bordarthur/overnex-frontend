import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { Cartao } from '../../../contracts/painel';
import { CartaoPainel } from '../CartaoPainel';
import type { PropsCartoesTela } from '../CartoesDaTela';
import { linhasDoResultado } from '../resultado/linhas';
import { CurvaEscolhidaContext, type CurvaEscolhida } from './curvaEscolhida';
import './Clientes.css';

/**
 * Cartões de Clientes e atendimentos no padrão M3.8 (mockup M3.7.0): um embaixo do outro, na ordem da
 * API; dois seguidos que somam 12 colunas ficam lado a lado, com o cabeçalho do mais baixo crescendo até
 * o do mais alto (o gráfico dos dois começa na mesma linha). Os quadros da Curva ABC e a lista "Itens da
 * curva" dividem a curva escolhida.
 */
export function CartoesClientes({ cartoes }: PropsCartoesTela) {
  const [curva, setCurva] = useState<{ curva: string | null; pedido: number }>({ curva: null, pedido: 0 });
  const escolha = useMemo<CurvaEscolhida>(
    () => ({
      ...curva,
      escolher: (id, rolar = false) =>
        setCurva((atual) => ({ curva: id, pedido: rolar ? atual.pedido + 1 : atual.pedido })),
    }),
    [curva],
  );
  return (
    <CurvaEscolhidaContext.Provider value={escolha}>
      <div className="cl-painel">
        {linhasDoResultado(cartoes).map((l) =>
          l.par ? (
            <Par key={`${l.cartoes[0].id}+${l.cartoes[1].id}`} cartoes={l.cartoes} />
          ) : (
            <CartaoPainel key={l.cartao.id} cartao={l.cartao} />
          ),
        )}
      </div>
    </CurvaEscolhidaContext.Provider>
  );
}

/** Dois cartões lado a lado, com os cabeçalhos da mesma altura (empilham abaixo de 1000 px). */
function Par({ cartoes }: { cartoes: [Cartao, Cartao] }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    let quadro = 0;
    const alinhar = () => {
      const cabs = [...el.querySelectorAll<HTMLElement>(':scope > .card > .vd-gh')];
      cabs.forEach((c) => (c.style.minHeight = ''));
      const [a, b] = cabs;
      // empilhados (um embaixo do outro), cada um fica com a sua altura
      if (!a || !b || Math.abs(a.offsetTop - b.offsetTop) > 2) return;
      const alto = Math.max(a.offsetHeight, b.offsetHeight);
      cabs.forEach((c) => (c.style.minHeight = `${alto}px`));
    };
    const agendar = () => {
      cancelAnimationFrame(quadro);
      quadro = requestAnimationFrame(alinhar);
    };
    const ro = new ResizeObserver(agendar);
    ro.observe(el);
    void document.fonts?.ready.then(agendar);
    return () => {
      cancelAnimationFrame(quadro);
      ro.disconnect();
    };
  }, []);
  return (
    <div className="cl-pares" ref={ref}>
      <CartaoPainel cartao={cartoes[0]} />
      <CartaoPainel cartao={cartoes[1]} />
    </div>
  );
}
