import { useId } from 'react';
import { ticksRedondos } from '../../../charts/geometria';
import { useLargura } from '../../../charts/useLargura';
import { CaixaExplicativa } from '../../../components/padrao/CaixaExplicativa';
import { idDaCaixa, useCaixas } from '../../../components/padrao/caixas';
import { CartaoGrande, Leitura } from '../../../components/padrao/CartaoGrande';
import { Dica } from '../../../components/padrao/Dica';
import { useDicaPorPonto } from '../../../components/padrao/dicaPorPonto';
import { useIdListrado } from '../../../components/padrao/idListrado';
import { ItemLegenda, ItensStatus, LegendaGrafico } from '../../../components/padrao/LegendaGrafico';
import { PadraoListrado } from '../../../components/padrao/Listrado';
import { classeDoStatus } from '../../../components/padrao/status';
import { Trechos } from '../../../components/Trechos';
import type { CartaoVdRitmo, DiaUtil } from '../../../contracts/vendas';
import { formatarRotulo } from '../../../format';
import { STATUS } from '../../../theme/status';
import { reais0 } from './formato';
import './Vendas.css';

/**
 * Ritmo por dia útil (manual 6.2 e 6.3): a venda de cada dia contra a meta do dia (traço preto), azul bateu
 * e laranja abaixo; nos dias que faltam, a nova meta do dia listrada (vermelha quando subiu, cinza quando não
 * baixou). Clicar numa barra abre o dia na caixa, embaixo do gráfico.
 */
export function Ritmo({ cartao: c }: { cartao: CartaoVdRitmo }) {
  const L = c.legenda;
  const base = useId();
  const caixas = useCaixas();
  const idDia = (i: number) => `${base}-dia-${i}`;
  const aberto = c.dias.findIndex((_, i) => caixas.aberta === idDia(i));
  const diaAberto = aberto >= 0 ? c.dias[aberto] : undefined;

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
      className="vd-ritmo"
      legenda={
        <LegendaGrafico>
          <ItensStatus
            presentes={c.dias.filter((d) => !d.futuro).map((d) => d.status)}
            nomes={{ saudavel: L.bateu, atencao: L.abaixo }}
          />
          <ItemLegenda marca={c.subiu ? 'vd-fut' : 'vd-fut-n'} nome={L.novaMeta} />
          <ItemLegenda marca="vd-tk" nome={L.metaDia} />
        </LegendaGrafico>
      }
    >
      <div className="vd-rt-b">
        <GraficoRitmo cartao={c} idDia={idDia} />
        {diaAberto?.detalhe && (
          <CaixaExplicativa
            id={idDia(aberto)}
            titulo={diaAberto.detalhe.titulo}
            textos={[diaAberto.detalhe.texto]}
            onFechar={caixas.fechar}
          >
            <div className="vgx-dd">
              <div className="vgx-dd-n">
                {diaAberto.detalhe.numeros.map((n) => (
                  <div key={n.rotulo}>
                    <span>{n.rotulo}</span>
                    <b className={n.status ? `t-${STATUS[n.status].classe}` : undefined}>{n.valor}</b>
                  </div>
                ))}
              </div>
              <table className="vgx-dd-t">
                <thead>
                  <tr>
                    {diaAberto.detalhe.itens.colunas.map((col, k) => (
                      <th key={col} className={k ? 'n' : undefined} scope="col">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {diaAberto.detalhe.itens.linhas.map((l, j) => (
                    <tr key={j}>
                      {l.map((v, k) => (
                        <td key={k} className={k ? 'n' : undefined}>
                          {v}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CaixaExplicativa>
        )}
        <Leitura>
          <Trechos trechos={c.leitura} />
        </Leitura>
      </div>
    </CartaoGrande>
  );
}

function GraficoRitmo({ cartao, idDia }: { cartao: CartaoVdRitmo; idDia: (i: number) => string }) {
  const [ref, largura] = useLargura<HTMLDivElement>();
  return (
    <div className="vgx-ch vd-rt" ref={ref}>
      {largura > 0 && <DesenhoRitmo c={cartao} w={largura} idDia={idDia} />}
    </div>
  );
}

function DesenhoRitmo({ c, w, idDia }: { c: CartaoVdRitmo; w: number; idDia: (i: number) => string }) {
  const caixas = useCaixas();
  const hach = useIdListrado('crit');
  const hachN = useIdListrado('neu');
  const L = c.legenda;
  const dias = c.dias;
  const n = dias.length;
  const H = w < 480 ? 300 : 360;
  const P = { l: 50, r: 6, t: 40, b: 38 };
  const iw = w - P.l - P.r;
  const ih = H - P.t - P.b;
  const passo = iw / n;
  const bw = Math.max(5, Math.min(26, passo * 0.62));
  const hi = Math.max(...dias.map((d) => Math.max(d.valor, d.meta))) * 1.1 || 1;
  const x = (i: number) => P.l + i * passo + (passo - bw) / 2;
  const y = (v: number) => P.t + ih - (v / hi) * ih;
  const futuros = dias.flatMap((d, i) => (d.futuro ? [i] : []));
  const f0 = futuros[0];
  const f1 = futuros[futuros.length - 1];
  const ticks = ticksRedondos(0, hi, 3).filter((t) => t > 0 && t < hi);
  const mostraValor = passo >= 26;
  const xHoje = f0 != null ? P.l + f0 * passo : null;
  const xs = dias.map((_, i) => x(i) + bw / 2);
  const { ponto, eventos } = useDicaPorPonto(xs);
  const nec = c.rotulos.necessario;
  // o rótulo da nova meta fica sobre os dias que faltam; se não couber (celular), sai: está na leitura
  const cabeNec = f0 != null && f1 != null && nec.length * 7 <= (f1 - f0 + 3) * passo;
  const aria = `${c.titulo}: ${dias
    .filter((d) => !d.futuro)
    .map((d) => `${d.titulo} ${reais0(d.valor)} (${L.metaDia.toLowerCase()} ${reais0(d.meta)})`)
    .join(', ')}; ${nec}`;

  const barra = (d: DiaUtil, i: number) => {
    const comum = {
      x: x(i),
      y: y(d.valor),
      width: bw,
      height: Math.max(1, y(0) - y(d.valor)),
      rx: 2,
    };
    if (d.futuro)
      return (
        <rect
          key={i}
          {...comum}
          className={`vd-b-fut vgx-lst-c ${d.subiu ? 'crit' : 'neu'}`}
          style={{ fill: d.subiu ? hach.url : hachN.url }}
        />
      );
    const classe = `vd-col st ${classeDoStatus(d.status)}`;
    if (!d.detalhe) return <rect key={i} {...comum} className={classe} />;
    const id = idDia(i);
    const aberta = caixas.aberta === id;
    return (
      <rect
        key={i}
        {...comum}
        className={`${classe} vgx-b-click${aberta ? ' vgx-on' : ''}`}
        role="button"
        tabIndex={0}
        aria-label={`Abrir ${d.detalhe.titulo}`}
        aria-expanded={aberta}
        aria-controls={aberta ? idDaCaixa(id) : undefined}
        onClick={(e) => caixas.alternar(id, e.currentTarget as unknown as HTMLElement)}
        onKeyDown={(e) => {
          if (e.key !== 'Enter' && e.key !== ' ') return;
          e.preventDefault();
          caixas.alternar(id, e.currentTarget as unknown as HTMLElement);
        }}
      />
    );
  };

  const d = ponto ? dias[ponto.indice] : undefined;
  return (
    <>
      <svg width={w} height={H} viewBox={`0 0 ${w} ${H}`} role="group" aria-label={aria} {...eventos}>
        <PadraoListrado id={hach.id} tipo="crit" />
        <PadraoListrado id={hachN.id} tipo="neu" />
        {ticks.map((t) => (
          <g key={t} className="vgx-grade">
            <line x1={P.l} x2={P.l + iw} y1={y(t)} y2={y(t)} />
            <text x={P.l - 6} y={y(t) + 4} textAnchor="end">
              {reais0(t)}
            </text>
          </g>
        ))}
        <line className="vgx-base" x1={P.l} x2={P.l + iw} y1={y(0)} y2={y(0)} />
        {xHoje != null && <line className="vgx-hoje" x1={xHoje} x2={xHoje} y1={P.t - 18} y2={y(0)} />}
        {xHoje != null && (
          <text className="vgx-eixo forte" x={xHoje} y={P.t - 22} textAnchor="middle">
            {c.rotulos.hoje}
          </text>
        )}
        {dias.map(barra)}
        {/* traço da meta de cada dia (com a sazonalidade), por cima da barra */}
        {dias.map((dd, i) => (
          <line
            key={`m${i}`}
            className="vd-tk"
            x1={x(i) - 3}
            x2={x(i) + bw + 3}
            y1={y(dd.meta)}
            y2={y(dd.meta)}
          />
        ))}
        {mostraValor &&
          dias.map(
            (dd, i) =>
              !dd.futuro && (
                <text
                  key={`v${i}`}
                  className="vd-v"
                  x={x(i) + bw / 2}
                  y={Math.min(y(dd.valor), y(dd.meta)) - 6}
                  textAnchor="middle"
                >
                  {formatarRotulo(dd.valor / 1000, 'qtd', 0)}
                </text>
              ),
          )}
        {cabeNec && f0 != null && f1 != null && (
          <text
            className={`vgx-fim ${c.subiu ? 'nec' : 'vd-mantida'}`}
            textAnchor="middle"
            x={Math.max(P.l + nec.length * 3.5, Math.min((x(f0) + x(f1) + bw) / 2, w - 2 - nec.length * 3.5))}
            y={Math.min(...futuros.map((i) => Math.min(y(dias[i]!.valor), y(dias[i]!.meta)))) - 8}
          >
            {nec}
          </text>
        )}
        {dias.map((dd, i) => (
          <g key={`e${i}`}>
            <text
              className={`vgx-dia${f0 != null && i === f0 - 1 ? ' hoje' : ''}`}
              x={x(i) + bw / 2}
              y={H - 20}
              textAnchor="middle"
            >
              {passo >= 22 || (f0 != null && i === f0 - 1) || (i % 2 === 0 && i !== f0) ? dd.rotulo : ''}
            </text>
            <text
              className={`vd-sem${dd.marca ? ' marca' : ''}`}
              x={x(i) + bw / 2}
              y={H - 6}
              textAnchor="middle"
            >
              {passo >= 24 ? dd.semana : dd.semana.slice(0, 1)}
            </text>
          </g>
        ))}
        {ponto && (
          <line className="vgx-guia" x1={xs[ponto.indice]} x2={xs[ponto.indice]} y1={P.t} y2={y(0)} />
        )}
      </svg>
      <Dica
        aberta={d != null}
        x={ponto?.x ?? 0}
        y={ponto?.y ?? 0}
        titulo={d?.titulo ?? ''}
        linhas={
          d
            ? [
                {
                  rotulo: d.futuro ? L.novaMetaDia : L.vendido,
                  valor: reais0(d.valor),
                  classe: d.futuro ? (d.subiu ? 'nec' : 'cinza') : 'vd-real',
                },
                { rotulo: d.futuro ? L.metaOriginal : L.metaDia, valor: reais0(d.meta), classe: 'vd-tk' },
                c.media && { rotulo: L.media, valor: reais0(c.media.valor), classe: 'vd-txt' },
                d.detalhe && { rotulo: 'Clique para abrir o dia', valor: '', classe: 'dica' },
              ]
            : []
        }
      />
    </>
  );
}
