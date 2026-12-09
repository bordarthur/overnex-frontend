import type { ComponentType } from 'react';
import type { Cartao, TelaPainel } from '../../contracts/painel';
import { CartaoPainel } from './CartaoPainel';
import { CartoesClientes } from './clientes/CartoesClientes';
import { CartoesEquipe } from './equipe/CartoesEquipe';
import { CartoesFluxoCaixa } from './fluxo-caixa/CartoesFluxoCaixa';
import { CartoesPessoas } from './pessoas/CartoesPessoas';
import { CartoesResultado } from './resultado/CartoesResultado';

export interface PropsCartoesTela {
  cartoes: Cartao[];
}

/** A grade de sempre: um cartão atrás do outro, na ordem em que vieram da API. */
export function GradeCartoes({ cartoes }: PropsCartoesTela) {
  return (
    <div className="grid">
      {cartoes.map((c) => (
        <CartaoPainel key={c.id} cartao={c} />
      ))}
    </div>
  );
}

/**
 * Telas com arranjo próprio dos cartões (padrão M3.8: pares, grupos). Cada uma mora na sua pasta;
 * as outras usam a grade de sempre.
 */
const CARTOES_POR_TELA: Partial<Record<TelaPainel, ComponentType<PropsCartoesTela>>> = {
  clientes: CartoesClientes,
  'equipe-comercial': CartoesEquipe,
  'fluxo-caixa': CartoesFluxoCaixa,
  pessoas: CartoesPessoas,
  resultado: CartoesResultado,
};

export function CartoesDaTela({ tela, cartoes }: PropsCartoesTela & { tela: TelaPainel }) {
  const Cartoes = CARTOES_POR_TELA[tela] ?? GradeCartoes;
  return <Cartoes cartoes={cartoes} />;
}
