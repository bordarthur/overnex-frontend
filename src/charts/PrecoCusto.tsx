import type { GraficoPrecoCusto } from '../contracts/painel';
import { LinhaDica, Tooltip } from '../components/Tooltip';
import { formatarValor } from '../format';
import { formatarEixo, useFoco } from './escala';
import { passoDosRotulos, ticksRedondos } from './geometria';
import { useLargura } from './useLargura';
import './charts.css';

interface Props {
  grafico: GraficoPrecoCusto;
  aria: string;
  altura?: number;
}

/** Preço e custo mês a mês, com a faixa da margem embaixo (Compra × preço). */
export function PrecoCusto(props: Props) {
  const [ref, largura] = useLargura<HTMLDivElement>();
  return (
    <div className="chart pc-graf" ref={ref}>
      {largura > 0 && props.grafico.pontos.length > 1 && <Desenho {...props} largura={largura} />}
    </div>
  );
}

const caminho = (pts: (readonly [number, number])[]) =>
  'M' + pts.map(([a, b]) => `${a.toFixed(1)},${b.toFixed(1)}`).join('L');

function Desenho({ grafico, aria, altura = 330, largura }: Props & { largura: number }) {
  const { pontos, nomes, modo } = grafico;
  const n = pontos.length;
  const reais = modo === 'reais';
  const { foco, mover, sair } = useFoco(n, 'ponto');
  const eixo = formatarEixo({ unidade: grafico.unidade, casas: 0 });
  const casas = grafico.casas ?? 1;
  // na dica: R$ cheio com o sufixo ("R$ 46,90 por kg") ou o % com sinal
  const naDica = (v: number) =>
    reais
      ? formatarValor({ valor: v, unidade: 'brl', compacto: false, casas: 2, sufixo: grafico.sufixo })
      : formatarValor({ valor: v, unidade: 'pct', casas }, { comSinal: true });
  const noFim = (v: number) =>
    reais
      ? formatarValor({ valor: v, unidade: 'brl', compacto: false, casas: 2 })
      : formatarValor({ valor: v, unidade: 'pct', casas }, { comSinal: true });
  const em = grafico.escalaMargem;
  const margemTxt = (v: number) => formatarValor({ valor: v, unidade: em.unidade, casas: em.casas ?? 1 });

  const W = Math.max(300, largura);
  const H = altura;
  const estreito = W < 520;
  const faixa = Math.round(Math.min(96, Math.max(70, H * 0.27)));
  const ult = pontos[n - 1]!;
  const larguraFim = Math.max(noFim(ult.preco).length, noFim(ult.custo).length) * 6.6 + 64;
  const P = { l: reais ? 52 : 44, r: estreito ? (reais ? 58 : 48) : Math.min(150, larguraFim), t: 14, b: 34 };
  const iw = W - P.l - P.r;
  const altoPrincipal = H - P.t - P.b - faixa - 18;
  const topoFaixa = P.t + altoPrincipal + 22;
  const x = (i: number) => P.l + (i * iw) / (n - 1);

  // escala de cima (só geometria)
  const vals = pontos.flatMap((p) => [p.preco, p.custo]);
  let lo = Math.min(...vals, reais ? Infinity : 0);
  let hi = Math.max(...vals);
  const sp = hi - lo || 1;
  lo -= sp * 0.08;
  hi += sp * 0.1;
  const ticks = ticksRedondos(lo, hi, 4);
  lo = Math.min(lo, ticks[0] ?? lo);
  hi = Math.max(hi, ticks[ticks.length - 1] ?? hi);
  const y = (v: number) => P.t + altoPrincipal - ((v - lo) / (hi - lo)) * altoPrincipal;

  // escala da faixa da margem
  const ref = grafico.referenciaMargem;
  const ms = [...pontos.map((p) => p.margem), ...(ref ? [ref.valor] : [])];
  let mlo = Math.min(...ms);
  let mhi = Math.max(...ms);
  const msp = Math.max(mhi - mlo, 1);
  mlo -= msp * 0.25;
  mhi += msp * 0.35;
  const altoFaixa = faixa - 6;
  const ym = (v: number) => topoFaixa + altoFaixa - ((v - mlo) / (mhi - mlo)) * altoFaixa;

  // o último trecho (até o mês aberto) fica tracejado
  const parcial = Boolean(ult.parcial);
  const corte = parcial ? n - 1 : n;
  const linha = (sel: (p: GraficoPrecoCusto['pontos'][number]) => number, classe: string) => {
    const pts = pontos.map((p, i) => [x(i), sel(p)] as const);
    return (
      <>
        <path className={classe} d={caminho(pts.slice(0, corte))} />
        {parcial && <path className={`${classe} pc-parcial`} d={caminho(pts.slice(corte - 1))} />}
      </>
    );
  };
  // entre as linhas: a alta do custo que não foi para o preço (variação) ou a margem por kg (reais)
  const area = reais
    ? caminho([
        ...pontos.map((p, i) => [x(i), y(p.preco)] as const),
        ...pontos.map((p, i) => [x(i), y(p.custo)] as const).reverse(),
      ]) + 'Z'
    : caminho([
        ...pontos.map((p, i) => [x(i), y(Math.max(p.custo, p.preco))] as const),
        ...pontos.map((p, i) => [x(i), y(p.preco)] as const).reverse(),
      ]) + 'Z';

  // rótulos no fim das linhas, sem encostar um no outro; no celular, só o número
  const fimRotulo = (nome: string, v: number) =>
    estreito ? noFim(v) : `${nome.replace(' médio', '')} ${noFim(v)}`;
  const fins = [
    { texto: fimRotulo(nomes.custo, ult.custo), y: y(ult.custo) + 4, classe: 'pc-fim pc-fim-custo' },
    { texto: fimRotulo(nomes.preco, ult.preco), y: y(ult.preco) + 4, classe: 'pc-fim pc-fim-preco' },
  ].sort((a, b) => a.y - b.y);
  if (fins[1]!.y - fins[0]!.y < 15) {
    const meio = (fins[0]!.y + fins[1]!.y) / 2;
    fins[0]!.y = meio - 7.5;
    fins[1]!.y = meio + 7.5;
  }

  const passo = passoDosRotulos(
    pontos.map((p) => p.rotulo),
    iw,
    { minimo: 46, peloMenos: 2 },
  );
  const margens = pontos.map((p, i) => [x(i), ym(p.margem)] as const);
  const primeiraMargem = pontos[0]!.margem;
  const pontoFoco = foco ? pontos[foco.i] : undefined;

  return (
    <>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={aria}>
        {ticks.map((t) => (
          <g key={t}>
            <line
              className={!reais && t === 0 ? 'ref zero' : 'gl'}
              x1={P.l}
              x2={W - P.r}
              y1={y(t)}
              y2={y(t)}
            />
            <text className="ax" x={P.l - 8} y={y(t) + 4} textAnchor="end">
              {reais ? eixo(t) : `${t > 0 ? '+' : ''}${eixo(t)}`}
            </text>
          </g>
        ))}
        <path className={reais ? 'pc-margem-area' : 'pc-gap'} d={area} />
        {linha((p) => y(p.custo), 'ln pc-ln-custo')}
        {linha((p) => y(p.preco), 'ln pc-ln-preco')}
        {parcial && (
          <>
            <circle className="pc-pt-aberto pc-cor-preco" cx={x(n - 1)} cy={y(ult.preco)} r={3.4} />
            <circle className="pc-pt-aberto pc-cor-custo" cx={x(n - 1)} cy={y(ult.custo)} r={3.4} />
          </>
        )}
        {fins.map((f) => (
          <text key={f.classe} className={f.classe} x={x(n - 1) + (estreito ? 6 : 10)} y={f.y}>
            {f.texto}
          </text>
        ))}
        {/* a faixa da margem */}
        <text className="pc-faixa-rot" x={P.l} y={topoFaixa - 6}>
          {nomes.margem}
        </text>
        <line
          className="pc-faixa-base"
          x1={P.l}
          x2={W - P.r}
          y1={topoFaixa + altoFaixa}
          y2={topoFaixa + altoFaixa}
        />
        {ref && (
          <>
            <line className="ref" x1={P.l} x2={W - P.r} y1={ym(ref.valor)} y2={ym(ref.valor)} />
            {estreito ? (
              <text
                className="pc-ref-rot"
                x={P.l + 4}
                y={ym(ref.valor) + (primeiraMargem >= ref.valor ? 13 : -5)}
              >
                {ref.rotulo}
              </text>
            ) : (
              <text className="pc-ref-rot" x={W - P.r} y={ym(ref.valor) - 5} textAnchor="end">
                {ref.rotulo}
              </text>
            )}
          </>
        )}
        <path className="pc-ln-margem" d={caminho(margens.slice(0, corte))} />
        {parcial && <path className="pc-ln-margem pc-parcial" d={caminho(margens.slice(corte - 1))} />}
        <circle className="pc-pt-margem" cx={margens[0]![0]} cy={margens[0]![1]} r={3} />
        <circle
          className={parcial ? 'pc-pt-aberto pc-cor-margem' : 'pc-pt-margem'}
          cx={margens[n - 1]![0]}
          cy={margens[n - 1]![1]}
          r={3.2}
        />
        <text className="pc-m-rot" x={margens[0]![0] - 6} y={margens[0]![1] + 4} textAnchor="end">
          {margemTxt(primeiraMargem)}
        </text>
        <text className="pc-m-rot forte" x={margens[n - 1]![0] + 7} y={margens[n - 1]![1] + 4}>
          {margemTxt(ult.margem)}
        </text>
        {/* eixo x: o mês aberto leva o "até" embaixo */}
        {pontos.map((p, i) =>
          (i % passo === 0 || i === n - 1) && !(i !== n - 1 && n - 1 - i < passo) ? (
            <text key={i} className="ax" x={x(i)} y={H - 16} textAnchor="middle">
              {p.rotulo}
            </text>
          ) : null,
        )}
        {parcial && grafico.parcial && (
          <text className="ax pc-ax-parcial" x={x(n - 1)} y={H - 3} textAnchor={estreito ? 'end' : 'middle'}>
            {grafico.parcial}
          </text>
        )}
        {pontoFoco && foco && (
          <g>
            <line className="guide on" x1={x(foco.i)} x2={x(foco.i)} y1={P.t} y2={topoFaixa + altoFaixa} />
            <circle className="pc-pt-preco" cx={x(foco.i)} cy={y(pontoFoco.preco)} r={3.6} />
            <circle className="pc-pt-custo" cx={x(foco.i)} cy={y(pontoFoco.custo)} r={3.6} />
            <circle className="pc-pt-margem" cx={x(foco.i)} cy={ym(pontoFoco.margem)} r={3.2} />
          </g>
        )}
        <rect
          className="ov"
          x={P.l}
          y={P.t}
          width={iw}
          height={topoFaixa + altoFaixa - P.t}
          fill="transparent"
          onMouseMove={mover}
          onMouseLeave={sair}
        />
      </svg>
      <Tooltip aberto={pontoFoco != null} x={foco?.x ?? 0} y={foco?.y ?? 0}>
        {pontoFoco && foco && (
          <>
            <b>
              {pontoFoco.titulo ?? pontoFoco.rotulo}
              {!reais && foco.i > 0 ? ` · desde ${pontos[0]!.rotulo}` : ''}
            </b>
            <LinhaDica rotulo={nomes.preco} valor={naDica(pontoFoco.preco)} />
            <LinhaDica rotulo={nomes.custo} valor={naDica(pontoFoco.custo)} />
            <LinhaDica rotulo={nomes.margem} valor={margemTxt(pontoFoco.margem)} />
          </>
        )}
      </Tooltip>
    </>
  );
}
