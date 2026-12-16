import { useMemo, useState, type FocusEvent, type KeyboardEvent, type MouseEvent } from 'react';
import { IconeQuadrante } from '../components/IconeQuadrante';
import { LinhaDica, Tooltip } from '../components/Tooltip';
import type { CartaoBcg, IdQuadranteBcg, PontoBcg } from '../contracts/painel';
import { formatarExibicao } from '../format';
import { formatarEixo } from './escala';
import { ticksRedondos } from './geometria';
import { ALTURA_ROTULO, larguraDoNome, posicionarRotulos, type Caixa } from './rotulosPontos';
import { useLargura } from './useLargura';
import { GradeY } from './GradeY';
import './charts.css';

interface Props {
  cartao: Pick<CartaoBcg, 'eixoX' | 'eixoY' | 'corteX' | 'corteY' | 'quadrantes'>;
  /** o nível desenhado: as famílias ou os produtos da família aberta */
  pontos: PontoBcg[];
  /** clicar numa família abre os produtos dela; sem ele, as bolhas não são botões */
  onAbrir?: (ponto: PontoBcg) => void;
  /** bolhas menores: os produtos de uma família aberta (as famílias têm bolhas maiores, abram ou não) */
  produtos?: boolean;
  aria: string;
}

/** Matriz BCG: volume contra margem (os eixos vêm da API), com os cortes nas médias e um quadrante em cada canto. */
export function MatrizBcg(props: Props) {
  const [ref, largura] = useLargura<HTMLDivElement>();
  return (
    <div className="chart" ref={ref}>
      {largura > 0 && props.pontos.length > 0 && <Desenho {...props} largura={largura} />}
    </div>
  );
}

// onde fica cada quadrante: Interrogação em cima à esquerda, Estrela em cima à direita
const CANTOS: Record<IdQuadranteBcg, { direita: boolean; cima: boolean }> = {
  interrogacao: { direita: false, cima: true },
  estrela: { direita: true, cima: true },
  abacaxi: { direita: false, cima: false },
  'vaca-leiteira': { direita: true, cima: false },
};
const ICONE = 18;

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
  const { W, H, P, iw, ih, X, Y, xt, yt, xm, ym, cantos, medXEsquerda, yMedX, bolhas, rotulos } = useMemo(
    () => geometria(cartao, pontos, produtos, largura),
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
          <rect
            className="qbg q-interrogacao"
            x={P.l}
            y={P.t}
            width={Math.max(0, xm - P.l)}
            height={Math.max(0, ym - P.t)}
          />
          <rect
            className="qbg q-estrela"
            x={xm}
            y={P.t}
            width={Math.max(0, W - P.r - xm)}
            height={Math.max(0, ym - P.t)}
          />
          <rect
            className="qbg q-abacaxi"
            x={P.l}
            y={ym}
            width={Math.max(0, xm - P.l)}
            height={Math.max(0, P.t + ih - ym)}
          />
          <rect
            className="qbg q-vaca-leiteira"
            x={xm}
            y={ym}
            width={Math.max(0, W - P.r - xm)}
            height={Math.max(0, P.t + ih - ym)}
          />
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
                x={c.direita ? c.x - ICONE - 6 : c.x + ICONE + 6}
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
          <text
            className="medl"
            x={medXEsquerda ? xm - 5 : xm + 5}
            y={yMedX}
            textAnchor={medXEsquerda ? 'end' : undefined}
          >
            {corteX.rotulo}
          </text>
          <text className="medl" x={W - P.r - 4} y={ym - 6} textAnchor="end">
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

/** Escalas, ticks, os cantos dos quadrantes, as medianas e onde fica o nome de cada bolha. */
function geometria(cartao: Props['cartao'], pontos: PontoBcg[], produtos: boolean, largura: number) {
  const { corteX, corteY, quadrantes } = cartao;
  const W = Math.max(320, largura);
  const H = W < 560 ? 380 : 440;

  // a escala inclui os cortes, com folga para as bolhas não encostarem na borda
  const xs = [...pontos.map((p) => p.x), corteX.valor];
  const ys = [...pontos.map((p) => p.y), corteY.valor];
  let x0 = Math.min(...xs);
  let x1 = Math.max(...xs);
  let y0 = Math.min(...ys);
  let y1 = Math.max(...ys);
  const px = Math.max(0.6, (x1 - x0) * 0.14);
  const py = Math.max(3, (y1 - y0) * 0.18);
  x0 = Math.max(0, x0 - px);
  x1 += px;
  y0 = y0 >= 0 ? Math.max(0, y0 - py) : y0 - py;
  y1 += py;
  const yt = ticksRedondos(y0, y1, 4).filter((t) => t >= y0 && t <= y1);
  // a margem esquerda cabe o maior rótulo do eixo Y ("R$ 15,00", cerca de 6px por letra) sem encostar
  // no título do eixo, que fica de pé junto da borda
  const fy = formatarEixo(cartao.eixoY);
  const rotuloY = Math.max(0, ...yt.map((t) => fy(t).length * 6));
  const P = { l: Math.max(52, Math.ceil(34 + rotuloY)), r: 20, t: 18, b: 44 };
  const iw = W - P.l - P.r;
  const ih = H - P.t - P.b;
  // os números do eixo X não se encostam: menos marcas quando o maior não cabe entre duas (no celular,
  // "10.000" a "70.000" ficavam grudados)
  const fx = formatarEixo(cartao.eixoX);
  const marcasX = (q: number) => ticksRedondos(x0, x1, q).filter((t) => t >= x0 && t <= x1);
  let xt = marcasX(5);
  for (let q = 4; q >= 1 && xt.length > 1; q--) {
    const vao = ((xt[1]! - xt[0]!) / (x1 - x0)) * iw;
    if (vao >= Math.max(...xt.map((t) => fx(t).length * 6.2)) + 10) break;
    xt = marcasX(q);
  }
  const X = (v: number) => P.l + ((v - x0) / (x1 - x0)) * iw;
  const Y = (v: number) => P.t + ih - ((v - y0) / (y1 - y0)) * ih;
  const maior = Math.max(...pontos.map((p) => p.tamanho), 1);
  const R = (t: number) => 6 + (produtos ? 14 : 19) * Math.sqrt(Math.max(0, t) / maior);
  const xm = X(corteX.valor);
  const ym = Y(corteY.valor);

  // nome e ícone de cada quadrante no canto dele; os nomes das bolhas não passam por cima
  const cantos = quadrantes.map((q) => {
    const { direita, cima } = CANTOS[q.id];
    const x = direita ? W - P.r - 12 : P.l + 12;
    const y = cima ? P.t + 12 : P.t + ih - 30;
    const w = ICONE + 6 + q.rotulo.length * 7.4;
    const caixa: Caixa = { x: direita ? x - w : x, y, w, h: ICONE };
    return { ...q, x, y, direita, caixa };
  });
  // os rótulos das medianas também (Poppins 10,5px, cerca de 5,9px por letra)
  const larguraMediana = (texto: string) => texto.length * 5.9;
  // o rótulo da média do eixo X fica embaixo, à direita do traço; se ali ele encostar no canto da Vaca
  // leiteira ou sair do gráfico (média perto da borda, como num recorte só de Abacaxi), vai para a
  // esquerda; se encostar dos dois lados (num canto ou no gráfico estreito, no celular), sobe acima
  // dos cantos, do lado em que cabe
  const wx = larguraMediana(corteX.rotulo);
  const cantoDireito = cantos.find((c) => c.id === 'vaca-leiteira')?.caixa;
  const cantoEsquerdo = cantos.find((c) => c.id === 'abacaxi')?.caixa;
  const cabeDireita = xm + 5 + wx <= W - P.r - 2;
  const cabeEsquerda = xm - 5 - wx >= P.l + 2;
  const livreDireita = cabeDireita && (cantoDireito == null || xm + 5 + wx + 6 <= cantoDireito.x);
  const livreEsquerda =
    cabeEsquerda &&
    (cantoEsquerdo == null || xm - 5 - wx - 6 >= cantoEsquerdo.x + cantoEsquerdo.w) &&
    (cantoDireito == null || xm - 5 + 6 <= cantoDireito.x);
  const medXAcima = !livreDireita && !livreEsquerda;
  const medXEsquerda = medXAcima ? !cabeDireita && cabeEsquerda : !livreDireita;
  const yMedX = medXAcima ? P.t + ih - 36 : P.t + ih - 6;
  const medianas: Caixa[] = [
    { x: medXEsquerda ? xm - 5 - wx : xm + 5, y: yMedX - 11, w: wx, h: 13 },
    {
      x: W - P.r - 4 - larguraMediana(corteY.rotulo),
      y: ym - 6 - 11,
      w: larguraMediana(corteY.rotulo),
      h: 13,
    },
  ];
  const bolhas = pontos.map((p) => ({ x: X(p.x), y: Y(p.y), r: R(p.tamanho) }));
  const rotulos = posicionarRotulos(
    pontos
      .map((p, i) => ({ p, i }))
      .filter(({ p }) => p.rotular)
      .sort((a, b) => b.p.tamanho - a.p.tamanho)
      .map(({ p, i }) => ({ i, largura: larguraDoNome(p.nome) })),
    bolhas,
    { x: P.l, y: P.t, w: iw, h: ih },
    [...cantos.map((c) => c.caixa), ...medianas],
  );
  return { W, H, P, iw, ih, X, Y, xt, yt, xm, ym, cantos, medXEsquerda, yMedX, bolhas, rotulos };
}
