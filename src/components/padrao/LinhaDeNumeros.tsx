import { useId, type ReactNode } from 'react';
import type { ItemVgx } from '../../contracts/padrao';
import { formatarExibicao } from '../../format';
import { CaixaExplicativa } from './CaixaExplicativa';
import { propsClicavel, temTexto, useCaixas } from './caixas';
import { Minigrafico } from './Minigrafico';
import { Sinal } from './Sinal';
import { classeDoStatus, setaDoDelta, textoDoDelta } from './status';
import './LinhaDeNumeros.css';

/** Um grupo de números da linha ("A receber", "A pagar"); o nome vai para o leitor de tela. */
export interface GrupoDeNumeros {
  rotulo?: string | null;
  itens: ItemVgx[];
}

interface Props {
  grupos: GrupoDeNumeros[];
  /** com o minigráfico de 6 meses embaixo de cada número (manual 5.3, os prazos de Receber e pagar) */
  minigrafico?: boolean;
  /** classe a mais na linha (`s12` quando ela é um cartão da grade) */
  className?: string;
  /** nome da linha para o leitor de tela ("Prazos médios") */
  rotulo?: string;
  /** o que vai na caixa depois do gráfico ampliado */
  naCaixa?: (item: ItemVgx) => ReactNode;
  /** textos da caixa; sem ela, só a `explicacao` do item */
  textosDaCaixa?: (item: ItemVgx) => (string | null | undefined)[];
}

/**
 * Linha de números do padrão M3.8 (manual 5.3): indicadores de apoio sem caixa, divididos por filetes
 * verticais finos. Rótulo 15 px, número 26 px, desvio na mesma linha e a referência embaixo; sinal de
 * 15 px no canto, sem filete. Com `minigrafico`, o gráfico de 6 meses (60 px) embaixo e os itens com a
 * mesma largura; entre dois grupos, o filete é o da borda (um degrau mais forte). Clicar num número abre
 * a caixa explicativa logo abaixo da linha.
 */
export function LinhaDeNumeros({
  grupos,
  minigrafico = false,
  className = '',
  rotulo,
  naCaixa,
  textosDaCaixa,
}: Props) {
  const base = useId();
  const caixas = useCaixas();
  const itens = grupos.flatMap((g, gi) =>
    g.itens.map((item, ii) => ({
      item,
      grupo: g.rotulo,
      novoGrupo: gi > 0 && ii === 0,
      id: `${base}-${gi}-${ii}`,
    })),
  );
  const aberto = itens.find((x) => x.id === caixas.aberta);
  const textosDo = (item: ItemVgx) => (textosDaCaixa ? textosDaCaixa(item) : [item.explicacao]);
  const classes = ['vgx-linha', 'vd-linha', minigrafico ? 'rp-pz' : '', className].filter(Boolean).join(' ');

  return (
    <>
      <div className={classes} role={rotulo ? 'group' : undefined} aria-label={rotulo}>
        {itens.map(({ item, grupo, novoGrupo, id }) => {
          // sem texto de explicação, o número não abre a caixa
          const { className: classeClique, ...clicavel } = temTexto(textosDo(item))
            ? propsClicavel(caixas, id)
            : { className: '' };
          return (
            <div
              key={id}
              className={`vgx-li st-${classeDoStatus(item.status)}${novoGrupo ? ' rp-pz-novo' : ''} ${classeClique}`.trim()}
              {...clicavel}
            >
              <span className="vgx-li-l">
                {item.rotulo}
                {grupo && <span className="visualmente-oculto"> ({grupo})</span>}
              </span>
              {item.status && <Sinal status={item.status} />}
              <b>{formatarExibicao(item.valor)}</b>
              {item.delta != null && (
                <span className={`vgx-t-d ${item.deltaRuim ? 't-crit' : 't-ok'}`}>
                  <span aria-hidden="true">{setaDoDelta(item.delta)}</span>
                  {textoDoDelta(item.delta)}
                </span>
              )}
              {item.curto && <span className="vgx-li-c">{item.curto}</span>}
              {minigrafico && item.tendencia && (
                <div className="rp-pz-g">
                  <Minigrafico tendencia={item.tendencia} status={item.status} alto={60} />
                </div>
              )}
            </div>
          );
        })}
      </div>
      {aberto && (
        <CaixaExplicativa
          key={aberto.id}
          id={aberto.id}
          titulo={aberto.item.rotulo}
          textos={textosDo(aberto.item)}
          tendencia={aberto.item.tendencia}
          status={aberto.item.status}
          regra={aberto.item.regra}
          telaDestino={aberto.item.telaDestino}
          onFechar={caixas.fechar}
        >
          {naCaixa?.(aberto.item)}
        </CaixaExplicativa>
      )}
    </>
  );
}
