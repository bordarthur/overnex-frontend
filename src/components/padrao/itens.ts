import type { ItemVgx } from '../../contracts/padrao';
import type { ItemDestaque } from '../../contracts/painel';

/** O item veio no padrão visual M3.8 (`padrao: 'vgx'`). */
export const ehItemVgx = (item: ItemDestaque): item is ItemVgx => 'padrao' in item && item.padrao === 'vgx';

/** A lista tem algum item no padrão M3.8: o topo inteiro vai para o desenho novo. */
export const temPadraoVgx = (itens: ItemDestaque[]) => itens.some(ehItemVgx);

/** Um item antigo numa lista do padrão novo: o contexto vira a referência da linha curta. */
export const comoVgx = (item: ItemDestaque): ItemVgx =>
  ehItemVgx(item)
    ? item
    : { padrao: 'vgx', rotulo: item.rotulo, valor: item.valor, curto: item.contexto, status: item.status };
