import type { HTMLAttributes, ReactNode } from 'react';
import type { ItemVgx, ProgressoVgx } from '../../contracts/padrao';
import { formatarExibicao } from '../../format';
import { caber } from '../caber';
import { Minigrafico } from './Minigrafico';
import { Sinal } from './Sinal';
import { classeDoStatus, setaDoDelta, textoDoDelta } from './status';
import './CartaoVgx.css';

type Props = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
  item: ItemVgx;
  /** altura do minigráfico (64; a seção alta da Visão geral usa 92) */
  alto?: number;
  /** peça entre a linha curta e o minigráfico (o acelerador das linhas de custo da Visão geral) */
  extra?: ReactNode;
};

/**
 * Cartão pequeno do padrão M3.8 (manual 5.2): rótulo (15 px), sinal de 15 px no canto, número de 34 px
 * que diminui sozinho para caber (`.cabe`), linha curta `▲/▼ desvio` + referência e o minigráfico de 6
 * meses sempre na base (ou a barra de progresso). Filete do status pela classe `st-*`; sem status, neutro.
 * Para abrir a caixa, use dentro de `GradeVgx` (ou passe `propsClicavel` e a classe).
 */
export function CartaoVgx({ item, alto, extra, className = '', ...resto }: Props) {
  const texto = formatarExibicao(item.valor);
  const temGrafico = item.tendencia != null && item.tendencia.real.length > 1;
  return (
    <div className={`vgx-tile st-${classeDoStatus(item.status)} ${className}`.trim()} {...resto}>
      <div className="vgx-t-h">
        <span className="vgx-t-l">
          {item.rotulo}
          {item.origem === 'cadastro' && (
            <span className="nodw" title="Valor vem de cadastro manual, não do sistema do cliente">
              cadastro
            </span>
          )}
        </span>
        {item.status && <Sinal status={item.status} />}
      </div>
      <b className="vgx-t-v cabe" style={caber(texto)}>
        {texto}
      </b>
      <span className="vgx-t-c">
        {item.delta != null && (
          <span className={`vgx-t-d ${item.deltaRuim ? 't-crit' : 't-ok'}`}>
            <span aria-hidden="true">{setaDoDelta(item.delta)}</span>
            {textoDoDelta(item.delta)}
          </span>
        )}
        {item.curto && <span>{item.curto}</span>}
      </span>
      {extra && <div className="vgx-t-ac">{extra}</div>}
      {item.progresso ? (
        <div className="vgx-t-g">
          <BarraProgresso progresso={item.progresso} />
        </div>
      ) : (
        temGrafico && (
          <div className="vgx-t-g">
            <Minigrafico tendencia={item.tendencia!} status={item.status} alto={alto} />
          </div>
        )
      )}
    </div>
  );
}

/**
 * Barra de progresso do cartão (Meta do mês, manual 5.9 em 12 px): do zero a `max` (a supermeta), o
 * vendido azul cheio, a projeção listrada e o traço laranja da meta; a legenda embaixo com os trechos.
 * As posições são geometria (valor ÷ max); os rótulos vêm prontos.
 */
export function BarraProgresso({ progresso: p }: { progresso: ProgressoVgx }) {
  const pos = (v: number) => `${Math.min(100, (v / p.max) * 100)}%`;
  return (
    <div className="vgx-pg">
      <div className="vgx-pg-bar" role="img" aria-label={p.aria}>
        {p.trechos.map((tr) => (
          <span
            key={`${tr.estilo}-${tr.de}`}
            className={`vgx-pg-t ${tr.estilo}`}
            style={{ left: pos(tr.de), width: `calc(${pos(tr.ate)} - ${pos(tr.de)})` }}
            title={tr.rotulo}
          />
        ))}
        {p.marcas.map((m) => (
          <i
            key={`${m.rotulo}-${m.valor}`}
            className={`vgx-pg-mk${m.secundaria ? ' sec' : ''}`}
            style={{ left: pos(m.valor) }}
          >
            <em>{m.rotulo}</em>
          </i>
        ))}
      </div>
      <div className="vgx-pg-leg" aria-hidden="true">
        {p.trechos.map((tr) => (
          <span key={`${tr.estilo}-${tr.de}`} className={tr.estilo}>
            <i />
            {tr.rotulo}
          </span>
        ))}
      </div>
    </div>
  );
}
