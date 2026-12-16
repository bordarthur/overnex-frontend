import { useLargura } from '../../../charts/useLargura';
import { Bloco, BlocosLadoALado } from '../../../components/padrao/BlocosLadoALado';
import { CartaoGrande } from '../../../components/padrao/CartaoGrande';
import { Dica } from '../../../components/padrao/Dica';
import { useDicaPorPonto } from '../../../components/padrao/dicaPorPonto';
import { centrado, pontosDe } from '../../../components/padrao/geometria';
import { useIdListrado } from '../../../components/padrao/idListrado';
import { ItemLegenda, ItensStatus, LegendaGrafico } from '../../../components/padrao/LegendaGrafico';
import { PadraoListrado } from '../../../components/padrao/Listrado';
import { classeDoStatus } from '../../../components/padrao/status';
import type { CartaoVdDozeMeses, MesDoze } from '../../../contracts/vendas';
import { formatarRotulo } from '../../../format';
import { pctInteiro, reais2 } from './formato';
import './Vendas.css';

type Legenda = CartaoVdDozeMeses['legenda'];

/**
 * Vendas nos últimos 12 meses: à esquerda, o vendido por mês contra a meta; à direita, os clientes que
 * compraram contra a meta de positivação, com a linha do ticket por cliente em cima. Status por mês (azul
 * bateu, laranja abaixo) e o mês corrente na projeção, listrado na cor de onde vai chegar.
 */
export function DozeMeses({ cartao: c }: { cartao: CartaoVdDozeMeses }) {
  const L = c.legenda;
  const linha = c.clientes.linha;
  return (
    <CartaoGrande
      titulo={c.titulo}
      largura={c.largura}
      explicacaoSimples={c.explicacaoSimples}
      textosDaCaixa={[c.explicacao]}
      regra={c.regra}
      telaDestino={c.telaDestino}
      status={c.status}
      id={c.id}
      className="vd-dz"
      legenda={
        <LegendaGrafico>
          <ItensStatus
            presentes={[...c.vendas.meses, ...c.clientes.meses].map((m) => m.status)}
            nomes={{ saudavel: L.bateu, atencao: L.abaixo }}
          />
          <ItemLegenda marca="vd-proj-n" nome={L.projecao} />
          <ItemLegenda marca="vd-tk" nome={L.meta} />
        </LegendaGrafico>
      }
    >
      <BlocosLadoALado className="vd-dz-b">
        <Bloco titulo={c.vendas.titulo} apoio={c.vendas.apoio}>
          <ColunasDoze
            meses={c.vendas.meses}
            legenda={L}
            fmtValor={(v) => formatarRotulo(v / 1e6, 'qtd', 2)}
            fmtDica={(v) => `R$ ${reais2(v)}`}
          />
        </Bloco>
        <Bloco titulo={c.clientes.titulo} apoio={c.clientes.apoio}>
          <ColunasDoze
            meses={c.clientes.meses}
            legenda={L}
            fmtValor={(v) => formatarRotulo(v, 'qtd', 0)}
            fmtDica={(v) => formatarRotulo(v, 'qtd', 0)}
            linha={linha?.nome}
          />
        </Bloco>
      </BlocosLadoALado>
    </CartaoGrande>
  );
}

interface PropsDoze {
  meses: MesDoze[];
  legenda: Legenda;
  fmtValor: (v: number) => string;
  fmtDica: (v: number) => string;
  // nome da linha do ticket, desenhada em cima das colunas
  linha?: string | null;
}

function ColunasDoze(props: PropsDoze) {
  const [ref, largura] = useLargura<HTMLDivElement>();
  return (
    <div className="vgx-ch vd-dz-ch" ref={ref}>
      {largura > 0 && <DesenhoDoze {...props} w={largura} />}
    </div>
  );
}

const ticket = (v: number) => `R$ ${formatarRotulo(v, 'qtd', 0)}`;

function DesenhoDoze({ meses, legenda: L, fmtValor, fmtDica, linha, w }: PropsDoze & { w: number }) {
  const n = meses.length;
  // os dois gráficos com a mesma altura (a base alinhada), com ou sem a linha do ticket em cima
  const H = 250;
  const faixaLinha = linha ? 62 : 0;
  const P = { l: 4, r: 4, t: 26 + faixaLinha, b: 24 };
  const iw = w - P.l - P.r;
  const ih = H - P.t - P.b;
  const passo = iw / n;
  const bw = Math.max(6, Math.min(30, passo * 0.6));
  const hi = Math.max(...meses.map((m) => Math.max(m.valor, m.meta))) * 1.1 || 1;
  const x = (i: number) => P.l + i * passo + (passo - bw) / 2;
  const y = (v: number) => P.t + ih - (v / hi) * ih;
  const stProj = classeDoStatus(meses[n - 1]?.status);
  const hach = useIdListrado(stProj);
  // o valor em cima de cada coluna só quando cabe no passo (Poppins 600 12: ~7 px por caractere); sem
  // espaço, fica só o do mês atual (manual M3.8, 6.4 e 9)
  const larguraValor = Math.max(...meses.map((mm) => fmtValor(mm.valor).length)) * 7 + 4;
  const todosValores = passo >= Math.max(30, larguraValor);
  const cada = passo >= 34 ? 2 : 3;
  const xs = meses.map((_, i) => x(i) + bw / 2);
  const { ponto, eventos } = useDicaPorPonto(xs);
  const m = ponto ? meses[ponto.indice] : undefined;

  let linhaEls = null;
  if (linha && n > 2) {
    const vs = meses.map((mm) => mm.ticket ?? 0);
    const lo = Math.min(...vs);
    const hiL = Math.max(...vs);
    const ly = (v: number) => 24 + (faixaLinha - 30) * (1 - (v - lo) / (hiL - lo || 1));
    const pts = meses.map((mm, i): [number, number] => [x(i) + bw / 2, ly(mm.ticket ?? 0)]);
    const real = pts.slice(0, n - 1);
    const [ax, ay] = real[n - 2]!;
    const [bx, by] = pts[n - 1]!;
    linhaEls = (
      <g className="vd-dz-l">
        <polyline className="vd-dz-lr" points={pontosDe(real)} />
        <line className="vd-dz-lp" x1={ax} y1={ay} x2={bx} y2={by} />
        {real.map(([cx, cy], i) => (
          <circle key={i} className="vgx-p-dot" cx={cx} cy={cy} r={2.2} />
        ))}
        <circle className="vgx-p-proj" cx={bx} cy={by} r={3.5} />
        {[0, n - 2].map((i) => (
          <text
            key={i}
            className="vd-v"
            x={pts[i]![0]}
            y={pts[i]![1] - 8}
            textAnchor={i === 0 ? 'start' : 'middle'}
          >
            {ticket(meses[i]?.ticket ?? 0)}
          </text>
        ))}
        <text className="vd-dz-lt" x={P.l} y={14}>
          {linha}
        </text>
      </g>
    );
  }

  return (
    <>
      <svg
        width={w}
        height={H}
        viewBox={`0 0 ${w} ${H}`}
        role="img"
        aria-label={meses
          .map((mm) => `${mm.rotulo}: ${fmtDica(mm.valor)} (${L.meta.toLowerCase()} ${fmtDica(mm.meta)})`)
          .join('; ')}
        {...eventos}
      >
        <PadraoListrado id={hach.id} tipo={stProj} />
        {linhaEls}
        <line className="vgx-base" x1={P.l} x2={P.l + iw} y1={y(0)} y2={y(0)} />
        {meses.map((mm, i) => (
          <rect
            key={mm.rotulo}
            className={mm.projecao ? `vd-colp vgx-lst-c ${stProj}` : `vd-col st ${classeDoStatus(mm.status)}`}
            style={mm.projecao ? { fill: hach.url } : undefined}
            x={x(i)}
            y={y(mm.valor)}
            width={bw}
            height={Math.max(1, y(0) - y(mm.valor))}
            rx={2}
          />
        ))}
        {meses.map((mm, i) => (
          <line
            key={`r${i}`}
            className="vd-tk"
            x1={x(i) - 3}
            x2={x(i) + bw + 3}
            y1={y(mm.meta)}
            y2={y(mm.meta)}
          />
        ))}
        {meses.map((mm, i) => {
          if (!todosValores && i !== n - 1) return null;
          const texto = fmtValor(mm.valor);
          return (
            <text
              key={`v${i}`}
              className={`vd-v${mm.projecao ? ' forte' : ''}`}
              {...centrado(x(i) + bw / 2, texto, w, mm.projecao ? 8.5 : 6.6)}
              y={Math.min(y(mm.valor), y(mm.meta)) - 7}
            >
              {texto}
            </text>
          );
        })}
        {meses.map((mm, i) => {
          if (i % cada !== (n - 1) % cada) return null;
          const r = mm.projecao ? `${mm.rotulo} proj.` : mm.rotulo;
          return (
            <text
              key={`e${i}`}
              className={`vgx-eixo${mm.projecao ? ' forte' : ''}`}
              {...centrado(x(i) + bw / 2, r, w)}
              y={H - 6}
            >
              {r}
            </text>
          );
        })}
        {ponto && (
          <line className="vgx-guia" x1={xs[ponto.indice]} x2={xs[ponto.indice]} y1={P.t} y2={y(0)} />
        )}
      </svg>
      <Dica
        aberta={m != null}
        x={ponto?.x ?? 0}
        y={ponto?.y ?? 0}
        titulo={m ? `${m.rotulo}${m.projecao ? ` · ${L.projecao.toLowerCase()}` : ''}` : ''}
        linhas={
          m
            ? [
                {
                  rotulo: m.projecao ? L.projecao : L.realizado,
                  valor: fmtDica(m.valor),
                  classe: `vd-st ${classeDoStatus(m.status)}`,
                },
                { rotulo: L.meta, valor: fmtDica(m.meta), classe: 'vd-tk' },
                { rotulo: L.pctMeta, valor: pctInteiro(m.pct), classe: 'dica' },
                !!linha && m.ticket != null && { rotulo: linha, valor: ticket(m.ticket), classe: 'real' },
              ]
            : []
        }
      />
    </>
  );
}
