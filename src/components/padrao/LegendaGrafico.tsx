import type { ReactNode } from 'react';
import type { Status } from '../../contracts/visaoGeral';
import { STATUS } from '../../theme/status';
import './LegendaGrafico.css';

/**
 * Um item de legenda (manual 6.5): a marca (`.vgx-mk <marca>`) e o nome. Marcas portadas do mockup:
 * linhas (`real`, `vend`, `meta`, `prev`, `nec`, `tk`, `orc`, `vd-real`, `vd-sup`, `vd-tk`, `vd-falta-l`,
 * `rp-media`), quadrados (`ok`, `warn`, `crit`, `cbar`, `acima`, `vd-real-q`), listrados (`fut`, `fut-n`,
 * `vd-proj-q`, `vd-falta-q`, `vd-fut`, `vd-fut-n`, `vd-proj-n`) e traços verticais (`ideal`, `vd-mk-meta`).
 */
export function ItemLegenda({ marca, nome }: { marca: string; nome: ReactNode }) {
  return (
    <span>
      <i className={`vgx-mk ${marca}`} aria-hidden="true" />
      {nome}
    </span>
  );
}

/** Nomes das cores das barras contra a meta (manual 6.2), na ordem da legenda: azul, laranja. */
const NOMES_PADRAO: Partial<Record<Status, string>> = {
  saudavel: 'Bateu a meta',
  atencao: 'Abaixo da meta',
};

/**
 * Legenda de status por item (manual 6.5): só os status que estão desenhados (`presentes`, o que veio da
 * API nas barras), sempre na ordem dos `nomes` (azul, laranja). Os nomes podem vir do contrato.
 */
export function ItensStatus({
  presentes,
  nomes = NOMES_PADRAO,
}: {
  presentes: (Status | null | undefined)[];
  nomes?: Partial<Record<Status, string>>;
}) {
  return (
    <>
      {(Object.keys(nomes) as Status[])
        .filter((st) => presentes.includes(st))
        .map((st) => (
          <ItemLegenda key={st} marca={STATUS[st].classe} nome={nomes[st]} />
        ))}
    </>
  );
}

/** A legenda do gráfico (13,5 px, `--ink-3`): os itens lado a lado, que não quebram no meio. */
export function LegendaGrafico({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`vgx-leg ${className}`.trim()}>{children}</div>;
}
