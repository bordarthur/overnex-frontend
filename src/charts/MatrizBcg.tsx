import { useMemo, useState, type FocusEvent, type KeyboardEvent, type MouseEvent } from 'react';
import { IconeQuadrante } from '../components/IconeQuadrante';
import { LinhaDica, Tooltip } from '../components/Tooltip';
import type { PontoBcg } from '../contracts/painel';
import { formatarExibicao } from '../format';
import { formatarEixo } from './escala';
import { geometriaBcg, ICONE, VAO_ICONE, type CartaoMatriz } from './geometriaBcg';
import { ALTURA_ROTULO } from './rotulosPontos';
import { useLargura } from './useLargura';
import { GradeY } from './GradeY';
import './charts.css';

interface Props {
  cartao: CartaoMatriz;
  /** o nível desenhado: as famílias ou os produtos da família aberta */
  pontos: PontoBcg[];
  /** clicar numa família abre os produtos dela; sem ele, as bolhas não são botões */
  onAbrir?: (ponto: PontoBcg) => void;
  /** bolhas menores: os produtos de uma família aberta (as famílias têm bolhas maiores, abram ou não) */
  produtos?: boolean;
  aria: string;
}

/**
 * Matriz BCG: volume contra margem (os eixos vêm da API), com os cortes nas médias, no meio do desenho, e um
 * quadrante do mesmo tamanho em cada canto (a escala de cada lado do corte é própria: ver geometriaBcg).
 */
export function MatrizBcg(props: Props) {
  const [ref, largura] = useLargura<HTMLDivElement>();
  return (
    <div className="chart" ref={ref}>
      {largura > 0 && props.pontos.length > 0 && <Desenho {...props} largura={largura} />}
    </div>
  );
}

interface Foco {
  ponto: PontoBcg;
  x: number;
  y: number;
}

function Desenho({ cartao, pontos, onAbrir, produtos = false, aria, largura }: Props & { largura: number }) {
  const { eixoX, eixoY, corteX, corteY } = cartao;
  const [foco, setFoco] = useState<Foco | null>(null);
  const fx = formatarEixo(eixoX);
  const fy = formatarEixo(eixoY);
  const familias = onAbrir != null;

  // a geometria só muda com os dados e o tamanho: a dica (o foco) não a recalcula
  const { W, H, P, iw, ih, X, Y, xt, yt, xm, ym, cantos, mediaX, mediaY, bolhas, rotulos } = useMemo(
    () => geometriaBcg(cartao, pontos, produtos, largura),
    [cartao, pontos, produtos, largura],
  );

  const mostrar = (ponto: PontoBcg) => (e: MouseEvent<SVGCircleElement>) =>
    setFoco({ ponto, x: e.clientX, y: e.clientY });
  // pelo teclado, a dica fica sobre a bolha em foco
  const focar = (ponto: PontoBcg) => (e: FocusEvent<SVGCircleElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setFoco({ ponto, x: r.left + r.width / 2, y: r.top });
  };
  const teclar = (ponto: PontoBcg) => (e: KeyboardEvent<SVGCircleElement>) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    setFoco(null);
    onAbrir?.(ponto);
  };

  return (
    <>
      <svg className="bcg" width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="group" aria-label={aria}>
        <g aria-hidden="true">
          {cantos.map((c) => (
            <rect
              key={c.id}
              className={`qbg q-${c.id}`}
              x={c.direita ? xm : P.l}
              y={c.cima ? P.t : ym}
              width={iw / 2}
              height={ih / 2}
            />
          ))}
          <GradeY ticks={yt} y={Y} x1={P.l} x2={W - P.r} rotulo={fy} />
          {xt.map((t) => (
            <text key={`x${t}`} className="ax" x={X(t)} y={H - 24} textAnchor="middle">
              {fx(t)}
            </text>
          ))}
          <text className="ax" x={P.l + iw / 2} y={H - 5} textAnchor="middle">
            {eixoX.rotulo} →
          </text>
          <text className="ax" transform={`translate(13 ${P.t + ih / 2}) rotate(-90)`} textAnchor="middle">
            {eixoY.rotulo} →
          </text>
          <line className="med" x1={xm} x2={xm} y1={P.t} y2={P.t + ih} />
          <line className="med" x1={P.l} x2={W - P.r} y1={ym} y2={ym} />
          {cantos.map((c) => (
            <g key={c.id} className={`qcanto q-${c.id}`}>
              <IconeQuadrante quadrante={c.id} tamanho={ICONE} x={c.direita ? c.x - ICONE : c.x} y={c.y} />
              <text
                className="qn"
                x={c.direita ? c.x - ICONE - VAO_ICONE : c.x + ICONE + VAO_ICONE}
                y={c.y + 14}
                textAnchor={c.direita ? 'end' : 'start'}
              >
                {c.rotulo}
              </text>
            </g>
          ))}
        </g>
        {/* as maiores embaixo, para as pequenas ficarem clicáveis */}
        {pontos
          .map((p, i) => ({ p, b: bolhas[i]! }))
          .sort((a, b) => b.p.tamanho - a.p.tamanho)
          .map(({ p, b }) => (
            <circle
              key={p.id}
              className={`bub q-${p.quadrante}${p.apagado ? ' dim' : ''}${familias ? ' abre' : ''}`}
              cx={b.x}
              cy={b.y}
              r={b.r}
              {...(familias
                ? {
                    role: 'button',
                    tabIndex: 0,
                    'aria-label': `${p.nome}: abrir os produtos`,
                    onClick: () => {
                      setFoco(null);
                      onAbrir(p);
                    },
                    onKeyDown: teclar(p),
                    onFocus: focar(p),
                    onBlur: () => setFoco(null),
                  }
                : { 'aria-hidden': true })}
              onMouseMove={mostrar(p)}
              onMouseLeave={() => setFoco(null)}
            />
          ))}
        <g aria-hidden="true">
          {/* as médias por cima das bolhas, com contorno da cor do fundo: uma bolha não as esconde */}
          <text className="medl" x={mediaX.x} y={mediaX.y} textAnchor={mediaX.ancora}>
            {corteX.rotulo}
          </text>
          <text
            className="medl"
            x={mediaY.ancora === 'end' ? W - P.r - 4 : mediaY.x}
            y={mediaY.y}
            textAnchor={mediaY.ancora}
          >
            {corteY.rotulo}
          </text>
          {rotulos.map(({ i, caixa, linha }) => {
            const p = pontos[i];
            if (!p) return null;
            return (
              <g key={p.id} className={p.apagado ? 'dim' : undefined}>
                {linha && <line className="ptlead" x1={linha[0]} y1={linha[1]} x2={linha[2]} y2={linha[3]} />}
                <text className="blab" x={caixa.x} y={caixa.y + ALTURA_ROTULO - 3}>
                  {p.nome}
                </text>
              </g>
            );
          })}
        </g>
      </svg>
      <Tooltip aberto={foco != null} x={foco?.x ?? 0} y={foco?.y ?? 0}>
        {foco && (
          <>
            <b>{foco.ponto.nome}</b>
            {foco.ponto.dica.map((d) => (
              <LinhaDica key={d.rotulo} rotulo={d.rotulo} valor={formatarExibicao(d.valor)} />
            ))}
          </>
        )}
      </Tooltip>
    </>
  );
}
