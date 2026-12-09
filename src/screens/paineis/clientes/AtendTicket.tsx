import { useLargura } from '../../../charts/useLargura';
import { Bloco, BlocosLadoALado } from '../../../components/padrao/BlocosLadoALado';
import { CartaoGrande } from '../../../components/padrao/CartaoGrande';
import { Dica } from '../../../components/padrao/Dica';
import { useDicaPorPonto } from '../../../components/padrao/dicaPorPonto';
import { centrado } from '../../../components/padrao/geometria';
import { useIdListrado } from '../../../components/padrao/idListrado';
import { ItemLegenda, LegendaGrafico } from '../../../components/padrao/LegendaGrafico';
import { PadraoListrado } from '../../../components/padrao/Listrado';
import { Trechos } from '../../../components/Trechos';
import type { CartaoClAtendTicket, MesAtendimentos } from '../../../contracts/clientes';
import { inteiro } from './formato';
import { LinhaCl } from './LinhaCl';
import '../vendas/Vendas.css';
import './Clientes.css';

// os dois gráficos do cartão com a mesma altura (a base na mesma linha)
const ALTO = 250;

/**
 * Atendimentos e ticket médio: à esquerda, os atendimentos de cada mês (o corrente com o realizado até
 * hoje em azul cheio e a projeção listrada em cima; a média de 12 meses tracejada); à direita, o ticket
 * médio em linha contra o orçado.
 */
export function AtendTicket({ cartao: c }: { cartao: CartaoClAtendTicket }) {
  const L = c.legenda;
  const temOrcado = c.ticket.referencia?.tipo === 'orcado';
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
      className="cl-card cl-at"
      legenda={
        <LegendaGrafico>
          {c.atendimentos.meses.some((m) => m.atual) && <ItemLegenda marca="cl-ate-q" nome={L.ate} />}
          {c.atendimentos.meses.some(temProjecao) && <ItemLegenda marca="vd-proj-q" nome={L.projecao} />}
          {c.atendimentos.media && L.media && <ItemLegenda marca="cl-media" nome={L.media} />}
          {temOrcado && L.orcado && <ItemLegenda marca="meta" nome={L.orcado} />}
        </LegendaGrafico>
      }
    >
      <BlocosLadoALado>
        <Bloco
          titulo={c.atendimentos.titulo}
          apoio={c.atendimentos.apoio}
          leitura={c.atendimentos.leitura.length > 0 && <Trechos trechos={c.atendimentos.leitura} />}
        >
          <ColunasAtendimentos cartao={c} />
        </Bloco>
        <Bloco
          titulo={c.ticket.titulo}
          apoio={c.ticket.apoio}
          leitura={c.ticket.leitura.length > 0 && <Trechos trechos={c.ticket.leitura} />}
        >
          <LinhaCl serie={c.ticket} alto={ALTO} />
        </Bloco>
      </BlocosLadoALado>
    </CartaoGrande>
  );
}

function ColunasAtendimentos({ cartao }: { cartao: CartaoClAtendTicket }) {
  const [ref, largura] = useLargura<HTMLDivElement>();
  return (
    <div className="vgx-ch cl-at-ch" ref={ref}>
      {largura > 0 && cartao.atendimentos.meses.length > 0 && <Desenho c={cartao} w={largura} />}
    </div>
  );
}

function Desenho({ c, w }: { c: CartaoClAtendTicket; w: number }) {
  const a = c.atendimentos;
  const L = c.legenda;
  const meses = a.meses;
  const media = a.media ?? null;
  const n = meses.length;
  const H = ALTO;
  const P = { l: 4, r: media ? 62 : 8, t: 26, b: 24 };
  const iw = w - P.l - P.r;
  const ih = H - P.t - P.b;
  const passo = iw / n;
  const bw = Math.max(6, Math.min(30, passo * 0.6));
  const hi = Math.max(...meses.map((m) => m.valor), media?.valor ?? 0) * 1.1 || 1;
  const x = (i: number) => P.l + i * passo + (passo - bw) / 2;
  const y = (v: number) => P.t + ih - (v / hi) * ih;
  const hach = useIdListrado('ok');
  const mostraValor = passo >= 30;
  const cada = passo >= 34 ? 2 : 3;
  const ym = media ? y(media.valor) : null;
  const xs = meses.map((_, i) => x(i) + bw / 2);
  const { ponto, eventos } = useDicaPorPonto(xs);
  const m = ponto ? meses[ponto.indice] : undefined;
  // o rótulo nunca fica em cima da linha da média: se ela passaria por ele, ele sobe (manual 6.4)
  const yRotulo = (v: number) => {
    const yv = y(v) - 7;
    return ym != null && yv > ym - 16 && yv < ym + 13 ? Math.min(y(v), ym) - 7 : yv;
  };

  return (
    <>
      <svg
        width={w}
        height={H}
        viewBox={`0 0 ${w} ${H}`}
        role="img"
        aria-label={`${a.titulo}: ${meses.map((mm) => `${mm.rotulo} ${inteiro(mm.valor)}`).join(', ')}${
          media ? `; ${(L.media ?? media.nome).toLowerCase()} ${media.rotulo}` : ''
        }`}
        {...eventos}
      >
        <PadraoListrado id={hach.id} tipo="ok" />
        <line className="vgx-base" x1={P.l} x2={P.l + iw} y1={y(0)} y2={y(0)} />
        {meses.map((mm, i) =>
          mm.atual && mm.ate != null ? (
            <g key={mm.rotulo}>
              <rect
                className="cl-col-ate"
                x={x(i)}
                y={y(mm.ate)}
                width={bw}
                height={Math.max(0, y(0) - y(mm.ate))}
                rx={2}
              />
              <rect
                className="vd-colp vgx-lst-c ok"
                style={{ fill: hach.url }}
                x={x(i)}
                y={y(mm.valor)}
                width={bw}
                height={Math.max(0, y(mm.ate) - y(mm.valor))}
              />
              {bw >= 26 && y(0) - y(mm.ate) >= 22 && (
                <text className="cl-in" x={x(i) + bw / 2} y={y(mm.ate) + 15} textAnchor="middle">
                  {inteiro(mm.ate)}
                </text>
              )}
            </g>
          ) : (
            <rect
              key={mm.rotulo}
              className="vd-col"
              x={x(i)}
              y={y(mm.valor)}
              width={bw}
              height={Math.max(1, y(0) - y(mm.valor))}
              rx={2}
            />
          ),
        )}
        {media && ym != null && (
          <>
            <line className="cl-media" x1={P.l} x2={P.l + iw + 4} y1={ym} y2={ym} />
            <text className="vgx-fim vd-fim cl-fim-media" x={P.l + iw + 10} y={ym - 3}>
              <tspan className="vd-fim-n" x={P.l + iw + 10}>
                {media.nome}
              </tspan>
              <tspan className="vd-fim-v" x={P.l + iw + 10} dy={17}>
                {media.rotulo}
              </tspan>
            </text>
          </>
        )}
        {meses.map((mm, i) => {
          if (!((mostraValor && i % cada === (n - 1) % cada) || mm.atual)) return null;
          const t = inteiro(mm.valor);
          return (
            <text
              key={`v${i}`}
              className={`vd-v${mm.atual ? ' forte' : ''}`}
              {...centrado(x(i) + bw / 2, t, P.l + iw, mm.atual ? 8.5 : 6.6)}
              y={yRotulo(mm.valor)}
            >
              {t}
            </text>
          );
        })}
        {meses.map(
          (mm, i) =>
            (i % cada === (n - 1) % cada || mm.atual) && (
              <text
                key={`e${i}`}
                className={`vgx-eixo${mm.atual ? ' forte' : ''}`}
                {...centrado(x(i) + bw / 2, mm.rotulo, P.l + iw)}
                y={H - 6}
              >
                {mm.rotulo}
              </text>
            ),
        )}
        {ponto && (
          <line className="vgx-guia" x1={xs[ponto.indice]} x2={xs[ponto.indice]} y1={P.t} y2={y(0)} />
        )}
      </svg>
      <Dica
        aberta={m != null}
        x={ponto?.x ?? 0}
        y={ponto?.y ?? 0}
        titulo={m ? (m.titulo ?? m.rotulo) : ''}
        linhas={
          m
            ? [
                m.atual && m.ate != null
                  ? { rotulo: L.ateHoje, valor: inteiro(m.ate), classe: 'cl-ate' }
                  : { rotulo: L.atendimentos, valor: inteiro(m.valor), classe: 'cl-mes' },
                temProjecao(m) && { rotulo: L.projecao, valor: inteiro(m.valor), classe: 'cl-proj' },
                media && { rotulo: L.media ?? media.nome, valor: media.rotulo, classe: 'cl-media' },
              ]
            : []
        }
      />
    </>
  );
}

/** O mês tem trecho listrado: o corrente com o mês aberto. Com o mês fechado, a API manda `ate` igual a `valor`. */
function temProjecao(m: MesAtendimentos) {
  return !!m.atual && m.ate != null && m.valor > m.ate;
}
