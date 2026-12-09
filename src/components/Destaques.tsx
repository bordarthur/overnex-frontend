import type { ItemDestaque, ItemValor } from '../contracts/painel';
import { formatarExibicao } from '../format';
import { STATUS } from '../theme/status';
import { GradeVgx } from './padrao/GradeVgx';
import { comoVgx, temPadraoVgx } from './padrao/itens';
import { LinhaDeNumeros } from './padrao/LinhaDeNumeros';
import { Pill } from './Pill';
import './Destaques.css';

/**
 * Os números grandes do topo (heroes do mockup), entre duas linhas. Com itens no padrão M3.8 (`padrao:
 * 'vgx'`), os cartões pequenos com minigráfico, que abrem a caixa explicativa (manual 5.2).
 */
export function Destaques({ itens }: { itens: ItemDestaque[] }) {
  if (temPadraoVgx(itens)) return <GradeVgx itens={itens.map(comoVgx)} className="vd-topo" />;
  const antigos = itens as ItemValor[];
  return (
    <div className="heroes" style={{ gridTemplateColumns: `repeat(${antigos.length}, minmax(0, 1fr))` }}>
      {antigos.map((d) => (
        <div key={d.rotulo} className="hero">
          <div className="h-top">
            <span className="h-label">{d.rotulo}</span>
            {d.status && <Pill status={d.status} />}
          </div>
          <strong className={`h-num${d.status === 'critico' ? ` t-${STATUS.critico.classe}` : ''}`}>
            {formatarExibicao(d.valor, { comSinal: d.comSinal })}
          </strong>
          {d.contexto && <span className="h-ctx">{d.contexto}</span>}
        </div>
      ))}
    </div>
  );
}

/**
 * Números de apoio, em linha, logo abaixo dos destaques. Com itens no padrão M3.8, a linha de números
 * (manual 5.3), que abre a caixa explicativa.
 */
export function Apoios({ itens }: { itens: ItemDestaque[] }) {
  if (temPadraoVgx(itens)) return <LinhaDeNumeros grupos={[{ itens: itens.map(comoVgx) }]} />;
  return (
    <div className="apoios">
      {(itens as ItemValor[]).map((a) => (
        <span key={a.rotulo} className="apoio">
          {a.rotulo}
          <b className={a.status ? `t-${STATUS[a.status].classe}` : undefined}>
            {formatarExibicao(a.valor, { comSinal: a.comSinal })}
          </b>
        </span>
      ))}
    </div>
  );
}
