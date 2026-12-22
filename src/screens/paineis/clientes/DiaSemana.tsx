import { useLargura } from '../../../charts/useLargura';
import { CartaoGrande, Leitura } from '../../../components/padrao/CartaoGrande';
import { Dica } from '../../../components/padrao/Dica';
import { useDicaPorPonto } from '../../../components/padrao/dicaPorPonto';
import { centrado, pontosDe } from '../../../components/padrao/geometria';
import { ItemLegenda, LegendaGrafico } from '../../../components/padrao/LegendaGrafico';
import { classeDoStatus } from '../../../components/padrao/status';
import { Trechos } from '../../../components/Trechos';
import type { CartaoClDiaSemana } from '../../../contracts/clientes';
import { inteiro, reaisInteiros } from './formato';
import { altoDoPar } from './par';
import '../vendas/Vendas.css';
import './Clientes.css';

/**
 * Movimento por dia da semana (poucas categorias: letra maior, manual 6.9): a média de atendimentos de
 * cada dia nos últimos 3 meses (barra) contra os 3 anteriores (traço) e, numa faixa em cima, a linha do
 * ticket médio do dia. A cor da barra é o status que vem da API: azul (`saudavel`), amarelo (`atencao`)
 * ou, no dia sem base de comparação, cinza. A legenda só mostra a cor que está em alguma barra.
 */
export function DiaSemana({ cartao: c }: { cartao: CartaoClDiaSemana }) {
  const L = c.legenda;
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
      className="cl-card cl-ds cl-par"
      legenda={
        <LegendaGrafico>
          {L.acima && c.dias.some((d) => d.status === 'saudavel') && (
            <ItemLegenda marca="ok" nome={L.acima} />
          )}
          {c.dias.some((d) => d.status === 'atencao') && <ItemLegenda marca="warn" nome={L.caiu} />}
          {c.dias.some((d) => !d.status) && <ItemLegenda marca="cbar" nome={L.periodo} />}
          <ItemLegenda marca="vd-tk" nome={L.antes} />
        </LegendaGrafico>
      }
    >
      <div className="cl-par-b">
        <Grafico c={c} />
        {c.leitura.length > 0 && (
          <Leitura>
            <Trechos trechos={c.leitura} />
          </Leitura>
        )}
      </div>
    </CartaoGrande>
  );
}

function Grafico({ c }: { c: CartaoClDiaSemana }) {
  const [ref, largura] = useLargura<HTMLDivElement>();
  return (
    <div className="vgx-ch cl-ds-ch" ref={ref}>
      {largura > 0 && c.dias.length > 0 && <Desenho c={c} w={largura} />}
    </div>
  );
}

function Desenho({ c, w }: { c: CartaoClDiaSemana; w: number }) {
  const L = c.legenda;
  const dias = c.dias;
  const n = dias.length;
  const H = altoDoPar(w);
  const faixaT = 78; // a linha do ticket fica numa faixa em cima
  const P = { l: 6, r: 6, t: faixaT + 30, b: 30 };
  const iw = w - P.l - P.r;
  const ih = H - P.t - P.b;
  const passo = iw / n;
  const bw = Math.max(18, Math.min(54, passo * 0.5));
  const curto = passo < 80; // nomes e valores curtos quando o passo é estreito
  const hi = Math.max(...dias.map((d) => Math.max(d.valor, d.antes))) * 1.06 || 1;
  const cx = (i: number) => P.l + i * passo + passo / 2;
  const y = (v: number) => P.t + ih - (v / hi) * ih;
  const tks = dias.map((d) => d.ticket);
  const lo = Math.min(...tks);
  const hiT = Math.max(...tks);
  const ly = (v: number) => 46 + (faixaT - 50) * (1 - (v - lo) / (hiT - lo || 1));
  const lp = dias.map((d, i): [number, number] => [cx(i), ly(d.ticket)]);
  const xs = dias.map((_, i) => cx(i));
  const { ponto, eventos } = useDicaPorPonto(xs);
  const d = ponto ? dias[ponto.indice] : undefined;

  return (
    <>
      <svg
        width={w}
        height={H}
        viewBox={`0 0 ${w} ${H}`}
        role="img"
        aria-label={`${c.titulo}: ${dias
          .map(
            (dd) =>
              `${dd.nome} ${inteiro(dd.valor)} (${L.antes.toLowerCase()} ${inteiro(dd.antes)}), ${L.ticketDica.toLowerCase()} ${reaisInteiros(dd.ticket)}`,
          )
          .join('; ')}`}
        {...eventos}
      >
        <text className="cl-ds-lt" x={P.l} y={13}>
          {L.ticket}
        </text>
        {n > 1 && <polyline className="cl-ds-l" points={pontosDe(lp)} />}
        {lp.map(([px, py], i) => (
          <circle key={`p${i}`} className="vgx-p-dot" cx={px} cy={py} r={3} />
        ))}
        {lp.map(([px, py], i) => {
          const t = curto ? inteiro(dias[i]!.ticket) : reaisInteiros(dias[i]!.ticket);
          return (
            <text
              key={`t${i}`}
              className="cl-ds-tv"
              {...centrado(px, reaisInteiros(dias[i]!.ticket), w, 7.2)}
              y={py - 10}
            >
              {t}
            </text>
          );
        })}
        <line className="vgx-base" x1={P.l} x2={P.l + iw} y1={y(0)} y2={y(0)} />
        {dias.map((dd, i) => (
          <rect
            key={`b${i}`}
            className={dd.status ? `vd-col st ${classeDoStatus(dd.status)}` : 'vd-col'}
            x={cx(i) - bw / 2}
            y={y(dd.valor)}
            width={bw}
            height={Math.max(1, y(0) - y(dd.valor))}
            rx={2}
          />
        ))}
        {dias.map((dd, i) => (
          <line
            key={`a${i}`}
            className="vd-tk"
            x1={cx(i) - bw / 2 - 4}
            x2={cx(i) + bw / 2 + 4}
            y1={y(dd.antes)}
            y2={y(dd.antes)}
          />
        ))}
        {dias.map((dd, i) => (
          <text
            key={`v${i}`}
            className="cl-ds-v"
            x={cx(i)}
            y={Math.min(y(dd.valor), y(dd.antes)) - 9}
            textAnchor="middle"
          >
            {inteiro(dd.valor)}
          </text>
        ))}
        {dias.map((dd, i) => (
          <text
            key={`e${i}`}
            className={`cl-ds-e${dd.status && dd.status !== 'saudavel' ? ' forte' : ''}`}
            x={cx(i)}
            y={H - 8}
            textAnchor="middle"
          >
            {curto ? dd.rotulo : dd.nome}
          </text>
        ))}
        {ponto && (
          <line className="vgx-guia" x1={xs[ponto.indice]} x2={xs[ponto.indice]} y1={P.t} y2={y(0)} />
        )}
      </svg>
      <Dica
        aberta={d != null}
        x={ponto?.x ?? 0}
        y={ponto?.y ?? 0}
        titulo={d?.nome ?? ''}
        linhas={
          d
            ? [
                {
                  rotulo: L.periodo,
                  valor: `${inteiro(d.valor)} ${L.porDia}`,
                  classe: d.status ? `vd-st ${classeDoStatus(d.status)}` : 'vd-st',
                },
                { rotulo: L.antes, valor: `${inteiro(d.antes)} ${L.porDia}`, classe: 'vd-tk' },
                { rotulo: L.variacao, valor: d.variacao, classe: 'dica0' },
                { rotulo: L.ticketDica, valor: reaisInteiros(d.ticket), classe: 'real' },
              ]
            : []
        }
      />
    </>
  );
}
