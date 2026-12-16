import type { GraficoCombo } from '../contracts/painel';
import { LinhaDica, Tooltip } from '../components/Tooltip';
import { formatarEixo, formatarNaDica, useFoco } from './escala';
import { dentroDaLargura, passoDosRotulos } from './geometria';
import { useLargura } from './useLargura';
import './charts.css';

interface Props {
  grafico: GraficoCombo;
  aria: string;
  altura?: number;
}

/** Barras com o traço da referência e uma linha em cima (comboChart do mockup), em azul e laranja. */
export function Combo(props: Props) {
  const [ref, largura] = useLargura<HTMLDivElement>();
  return (
    <div className="chart" ref={ref}>
      {largura > 0 && props.grafico.pontos.length > 0 && <Desenho {...props} largura={largura} />}
    </div>
  );
}

function Desenho({ grafico, aria, altura = 220, largura }: Props & { largura: number }) {
  const { pontos, nomes, escalaLinha } = grafico;
  const n = pontos.length;
  const { foco, mover, sair } = useFoco(n, 'faixa');
  const rotulo = formatarEixo(grafico);
  const naDica = formatarNaDica(grafico);
  const temLinha = escalaLinha != null && pontos.some((p) => p.linha != null);

  const W = Math.max(240, largura);
  const H = altura;
  const topo = temLinha ? 50 : 18;
  const P = { l: 4, r: 4, t: topo, b: 24 };
  const iw = W - P.l - P.r;
  const ih = H - P.t - P.b;
  const todos = [0, ...pontos.flatMap((p) => [p.valor, ...(p.referencia != null ? [p.referencia] : [])])];
  let lo = Math.min(...todos);
  let hi = Math.max(...todos);
  const sp = hi - lo || 1;
  hi += sp * 0.16;
  if (lo < 0) lo -= sp * 0.12;
  const y = (v: number) => P.t + ih - ((v - lo) / (hi - lo)) * ih;
  const slot = iw / n;
  const passoEixo = passoDosRotulos(
    pontos.map((p) => p.rotulo),
    iw,
    { minimo: 26 },
  );
  const bw = Math.min(26, slot * 0.62);
  const cx = (i: number) => P.l + slot * i + slot / 2;
  // um número a cada `passo` barras, contado do último mês (que sempre aparece), para dois vizinhos
  // nunca se encostarem: o passo sai da largura do maior texto (Poppins 600 12px, ~7,2 px por letra)
  const passoDe = (textos: string[]) =>
    Math.max(1, Math.ceil((Math.max(...textos.map((t) => t.length)) * 7.2 + 12) / slot));
  const passoValor = passoDe(pontos.map((p) => rotulo(p.valor)));
  const mostrarValor = (i: number) => (n - 1 - i) % passoValor === 0;

  let linha = null;
  if (temLinha && escalaLinha) {
    const fmtLinha = formatarEixo(escalaLinha);
    const vals = pontos.map((p) => p.linha ?? 0);
    const pl = Math.min(...vals);
    const ph = Math.max(...vals);
    const passoLinha = passoDe(vals.map(fmtLinha));
    const mostrar = (i: number) => (n - 1 - i) % passoLinha === 0;
    // o ponto mais alto fica a 20 px do topo: o número em cima dele (12 px) não sai do gráfico
    const py = (v: number) => 20 + (1 - (v - pl) / (ph - pl || 1)) * (topo - 36);
    linha = (
      <g>
        <polyline
          className="cpl"
          points={vals.map((v, i) => `${cx(i).toFixed(1)},${py(v).toFixed(1)}`).join(' ')}
        />
        {vals.map((v, i) => {
          // na borda, o número encosta nela por dentro
          const t = dentroDaLargura(cx(i), fmtLinha(v), W, 7.2);
          return (
            <g key={i}>
              <circle className="cpd" cx={cx(i)} cy={py(v)} r={2.4} />
              {mostrar(i) && (
                <text className="cpt" x={t.x} y={py(v) - 6} textAnchor={t.ancora}>
                  {fmtLinha(v)}
                </text>
              )}
            </g>
          );
        })}
      </g>
    );
  }
  const pontoFoco = foco ? pontos[foco.i] : undefined;

  return (
    <>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={aria}>
        <line className="ref zero" x1={P.l} x2={W - P.r} y1={y(0)} y2={y(0)} />
        {pontos.map((p, i) => {
          // azul e laranja (padrão M3.8, 11/12/2026): a `cor` da API, quando vem; sem ela, sem status ou
          // saudável em azul, e atenção em laranja (crítico também, por segurança: a API não manda mais)
          const laranja = p.cor ? p.cor === 'laranja' : p.status === 'atencao' || p.status === 'critico';
          const cor = laranja ? ' warn' : '';
          const t0 = y(Math.max(0, p.valor));
          const b0 = y(Math.min(0, p.valor));
          const yr = p.referencia != null ? y(p.referencia) : t0;
          // na borda, o número e o mês encostam nela por dentro, sem sair do gráfico
          const numero = dentroDaLargura(cx(i), rotulo(p.valor), W, 7.2);
          const mes = dentroDaLargura(cx(i), p.rotulo, W);
          return (
            <g key={i}>
              <rect
                className={`cb${cor}`}
                x={cx(i) - bw / 2}
                y={t0}
                width={bw}
                height={Math.max(1, b0 - t0)}
                rx={2}
              />
              {p.referencia != null && (
                <line className="co" x1={cx(i) - bw / 2 - 3} x2={cx(i) + bw / 2 + 3} y1={yr} y2={yr} />
              )}
              {mostrarValor(i) && (
                <text
                  className={`cv${cor}`}
                  x={numero.x}
                  y={p.valor >= 0 ? Math.min(t0, yr) - 5 : b0 + 12}
                  textAnchor={numero.ancora}
                >
                  {rotulo(p.valor)}
                </text>
              )}
              {i % passoEixo === 0 && (
                <text className="ax" x={mes.x} y={H - 7} textAnchor={mes.ancora}>
                  {p.rotulo}
                </text>
              )}
            </g>
          );
        })}
        {linha}
        <rect
          className="ov"
          x={P.l}
          y={0}
          width={iw}
          height={H}
          fill="transparent"
          onMouseMove={mover}
          onMouseLeave={sair}
        />
      </svg>
      <Tooltip aberto={pontoFoco != null} x={foco?.x ?? 0} y={foco?.y ?? 0}>
        {pontoFoco && (
          <>
            <b>{pontoFoco.titulo ?? pontoFoco.rotulo}</b>
            <LinhaDica rotulo={nomes.valor} valor={naDica(pontoFoco.valor)} />
            {pontoFoco.referencia != null && nomes.referencia && (
              <LinhaDica rotulo={nomes.referencia} valor={naDica(pontoFoco.referencia)} />
            )}
            {pontoFoco.linha != null && nomes.linha && escalaLinha && (
              <LinhaDica rotulo={nomes.linha} valor={formatarNaDica(escalaLinha)(pontoFoco.linha)} />
            )}
          </>
        )}
      </Tooltip>
    </>
  );
}
