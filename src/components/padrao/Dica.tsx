import { Tooltip } from '../Tooltip';
import './Dica.css';

/**
 * Uma linha da dica: o nome da série, o valor e a classe da marca (manual 6.6). Classes da marca
 * (`.vgx-tip-l`, portadas do mockup): `real` (traço claro), `ref` (tracejado cinza), `meta`, `prev`,
 * `nec`, `vend`, `tk`, `cinza`, `st ok|warn` (quadrado), `lst` e `lst warn` (listrado), `vd-txt` ou
 * `dica` (sem marca: valor que não está desenhado), `vd-st ok|warn|crit`, `vd-real`, `vd-sup`, `vd-tk`,
 * `rp-media`, `rp-st warn|c1|c2|c3`.
 */
export interface LinhaDaDica {
  rotulo: string;
  valor: string;
  classe?: string;
}

interface PropsDica {
  aberta: boolean;
  /** posição do ponteiro, em coordenadas da janela */
  x: number;
  y: number;
  titulo: string;
  linhas: (LinhaDaDica | null | false | undefined)[];
}

/**
 * Dica ao passar o mouse nos gráficos do padrão (manual 6.6): fundo grafite, título em Saira 800 13 e uma
 * linha por série com a marca dela e o valor à direita. Usa o `Tooltip` do app (posição e portal); a
 * linha guia vertical fica no gráfico (`.vgx-guia`). É um complemento do mouse: o gráfico já tem o resumo
 * no aria-label ou no texto do cartão.
 */
export function Dica({ aberta, x, y, titulo, linhas }: PropsDica) {
  return (
    <Tooltip aberto={aberta} x={x} y={y} className="vgx-dica">
      <b>{titulo}</b>
      {linhas.filter(Boolean).map((l) => {
        const { rotulo, valor, classe } = l as LinhaDaDica;
        return (
          <span key={rotulo} className={`vgx-tip-l${classe ? ` ${classe}` : ''}`}>
            <i aria-hidden="true" />
            {rotulo}
            <em>{valor}</em>
          </span>
        );
      })}
    </Tooltip>
  );
}
