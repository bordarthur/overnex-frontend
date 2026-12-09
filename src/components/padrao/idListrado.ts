import { useId } from 'react';

/** Cor do listrado: a do status (ok, warn, crit), neutro (neu) ou a do fluxo de caixa (entra, sai). */
export type TipoListrado = 'ok' | 'warn' | 'crit' | 'neu' | 'entra' | 'sai';

/** Id do padrão listrado de um gráfico e o `fill` dele: `<PadraoListrado id={id} … />` e `style={{ fill: url }}`. */
export function useIdListrado(tipo: TipoListrado) {
  const id = `vgx-lst-${tipo}-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  return { id, url: `url(#${id})` };
}
