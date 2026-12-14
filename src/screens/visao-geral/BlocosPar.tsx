import { LinkParaTela } from '../paineis/LinkParaTela';
import { Dica } from '../../components/padrao/Dica';
import { useDicaPorPonto } from '../../components/padrao/dicaPorPonto';
import { PadraoListrado } from '../../components/padrao/Listrado';
import { useIdListrado } from '../../components/padrao/idListrado';
import { FormaStatus } from '../../components/padrao/Sinal';
import { classeDoStatus } from '../../components/padrao/status';
import type {
  BlocoComprasMes,
  BlocoRealIdeal,
  BlocoSaude,
  BlocoSugestao,
} from '../../contracts/visaoGeralNovo';
import { formatarValor } from '../../format';
import { useTamanho } from './tamanho';
import '../../components/padrao/Grafico.css';

// ---------- estoque real × ideal ----------

/**
 * Estoque real × ideal por seção: a barra do real (na cor do status que veio da API), o traço preto do
 * ideal e, à direita, o desvio e o texto prontos.
 */
export function RealIdeal({ b }: { b: BlocoRealIdeal }) {
  const hi = Math.max(...b.linhas.map((l) => Math.max(l.real, l.ideal)), 1) * 1.04;
  const val = (v: number) => formatarValor({ valor: v, unidade: b.unidade, compacto: true });
  return (
    <div
      className="vgx-ri"
      role="img"
      aria-label={b.linhas
        .map(
          (l) => `${l.nome}: ${val(l.real)}, ${b.rotuloIdeal} ${val(l.ideal)}, ${l.desvio} ${l.desvioTexto}`,
        )
        .join('; ')}
    >
      {b.linhas.map((l, i) => {
        const c = classeDoStatus(l.status);
        return (
          <div key={l.nome} className="vgx-ri-l">
            <span className="vgx-ri-n">{l.nome}</span>
            <div className="vgx-ri-tr">
              <span className={`vgx-ri-b ${c}`} style={{ width: `${(l.real / hi) * 100}%` }} />
              <i className="vgx-ri-id" style={{ left: `${(l.ideal / hi) * 100}%` }}>
                {i === 0 && <b>{b.rotuloIdeal}</b>}
              </i>
            </div>
            <span className="vgx-ri-v">
              {val(l.real)}
              <small>
                {b.rotuloIdeal} {val(l.ideal)}
              </small>
            </span>
            <span className={`vgx-ri-d ${c}`}>
              {l.desvio}
              <small>{l.desvioTexto}</small>
            </span>
          </div>
        );
      })}
    </div>
  );
}

// ---------- saúde do estoque ----------

/**
 * Saúde do estoque como distribuição percentual (manual 6.7): uma barra em valor e outra em produtos, em
 * degradê de cinza na ordem das partes (a primeira no mais escuro), com o percentual (pronto da API) dentro
 * só das 3 maiores partes e só onde cabe (10% ou mais). Composição não é julgamento: sem cor de status.
 */
export function Saude({ b }: { b: BlocoSaude }) {
  return (
    <div className="vgx-sd">
      {b.linhas.map((l, k) => {
        const maiores = [...l.partes].sort((x, y) => y.valor - x.valor).slice(0, 3);
        return (
          <div key={l.rotulo} className={`vgx-sd-l${k ? ' sep' : ''}`}>
            <div className="vgx-sd-h">
              <span>{l.rotulo}</span>
              <b>{l.totalTexto}</b>
            </div>
            <div
              className="vgx-sd-bar"
              role="img"
              aria-label={`${l.rotulo}: ${l.partes.map((p) => `${p.nome} ${p.texto} (${p.percentual}%)`).join(', ')}`}
            >
              {l.partes.map((p, i) => (
                <span
                  key={p.nome}
                  className={`vgx-sd-p k${Math.min(i, 3)}`}
                  style={{ flexGrow: p.valor, flexBasis: 0 }}
                  title={`${p.nome}: ${p.percentual}%`}
                >
                  {maiores.includes(p) && p.percentual >= 10 && (
                    <em className={i === 0 ? 'forte' : undefined}>{p.percentual}%</em>
                  )}
                </span>
              ))}
            </div>
            <div className="vgx-sd-leg">
              {l.partes.map((p, i) => (
                <span key={p.nome} className={`k${Math.min(i, 3)}`}>
                  <i aria-hidden="true" />
                  <b>{p.nome}</b> <em>{p.texto}</em>
                </span>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ---------- compras em 6 meses ----------

/**
 * Compras dos últimos meses contra a régua (regra de exceção, manual 6.2): o orçado ou, sem ele, a mediana
 * (o nome vem na legenda). Acima dela em azul, dentro em laranja (o `acima` vem da API; pedido do usuário em 11/12/2026); o traço preto
 * tracejado é a régua. O mês corrente mostra o comprado até
 * hoje e, por cima, a projeção listrada na cor de onde vai chegar. Desenha pela altura do bloco (a base
 * desce até a da sugestão ao lado).
 */
export function ComprasMes({ b }: { b: BlocoComprasMes }) {
  const [ref, w, h] = useTamanho<HTMLDivElement>(300);
  return (
    <div className="vgx-ch vgx-cm" ref={ref}>
      {w > 0 && h > 0 && <Compras b={b} w={w} H={Math.max(h, 220)} />}
    </div>
  );
}

function Compras({ b, w, H }: { b: BlocoComprasMes; w: number; H: number }) {
  const P = { l: 0, r: 4, t: 36, b: 22 };
  const n = b.rotulos.length;
  const iw = w - P.l - P.r;
  const ih = H - P.t - P.b;
  const proj = b.parcial ? b.projetado : null;
  const hi = Math.max(...b.real, ...b.orcado, proj ?? 0, 1) * 1.1;
  const passo = iw / n;
  const bw = Math.max(6, Math.min(50, passo * 0.64));
  const x = (i: number) => P.l + i * passo + (passo - bw) / 2;
  const y = (v: number) => P.t + ih - (v / hi) * ih;
  const ultimoAcima = b.acima[n - 1] ?? false;
  const lst = useIdListrado(ultimoAcima ? 'ok' : 'warn');
  const val = (v: number) => formatarValor({ valor: v, unidade: 'brl', compacto: true }).replace('R$ ', '');
  const xs = b.rotulos.map((_, i) => x(i) + bw / 2);
  const { ponto, eventos } = useDicaPorPonto(xs);
  const i = ponto?.indice ?? 0;
  const correnteDica = proj != null && i === n - 1;
  const L = b.legenda;

  return (
    <>
      <svg
        width={w}
        height={H}
        viewBox={`0 0 ${w} ${H}`}
        role="img"
        aria-label={`${b.titulo}: ${b.rotulos
          .map((r, k) => `${r} ${val(b.real[k] ?? 0)} (${L.orcado.toLowerCase()} ${val(b.orcado[k] ?? 0)})`)
          .join(', ')}${proj != null ? `; ${L.projecao.toLowerCase()} ${val(proj)}` : ''}`}
        {...eventos}
      >
        <PadraoListrado id={lst.id} tipo={ultimoAcima ? 'ok' : 'warn'} />
        <line className="vgx-base" x1={P.l} x2={P.l + iw} y1={y(0)} y2={y(0)} />
        {b.real.map((v, k) => {
          const corrente = proj != null && k === n - 1;
          const acima = b.acima[k] ?? false;
          const orc = b.orcado[k] ?? 0;
          const cx = x(k) + bw / 2;
          return (
            <g key={b.rotulos[k] ?? k}>
              {corrente && (
                <rect
                  className={`vgx-cm-p${acima ? ' acima' : ''}`}
                  x={x(k)}
                  y={y(proj)}
                  width={bw}
                  height={Math.max(1, y(v) - y(proj))}
                  rx={3}
                  style={{ fill: lst.url }}
                />
              )}
              <rect
                className={`vgx-cm-b${acima ? ' acima' : ''}`}
                x={x(k)}
                y={y(v)}
                width={bw}
                height={Math.max(1, y(0) - y(v))}
                rx={corrente ? 0 : 3}
              />
              {corrente && bw >= 40 && (
                <text
                  className={`vgx-cm-in${acima ? ' acima' : ''}`}
                  x={cx}
                  y={(y(v) + y(0)) / 2 + 4}
                  textAnchor="middle"
                >
                  <tspan x={cx}>{val(v)}</tspan>
                  <tspan x={cx} dy={13} className="vgx-cm-in2">
                    {b.rotuloParcial}
                  </tspan>
                </text>
              )}
              <line className="vgx-cm-orc" x1={x(k) - 3} x2={x(k) + bw + 3} y1={y(orc)} y2={y(orc)} />
              {corrente ? (
                <text
                  className={`vgx-cm-v${acima ? ' acima' : ''}`}
                  x={cx}
                  y={Math.min(y(proj), y(orc)) - 18}
                  textAnchor="middle"
                >
                  <tspan x={cx} className="vgx-cm-pr">
                    {b.rotuloProjecao}
                  </tspan>
                  <tspan x={cx} dy={13}>
                    {val(proj)}
                  </tspan>
                </text>
              ) : (
                <text
                  className={`vgx-cm-v${acima ? ' acima' : ''}`}
                  x={cx}
                  y={Math.min(y(v), y(orc)) - 7}
                  textAnchor="middle"
                >
                  {val(v)}
                </text>
              )}
              <text className={`vgx-eixo${k === n - 1 ? ' forte' : ''}`} x={cx} y={H - 6} textAnchor="middle">
                {b.rotulos[k]}
              </text>
            </g>
          );
        })}
        {ponto && <line className="vgx-guia" x1={xs[i]} x2={xs[i]} y1={P.t} y2={y(0)} />}
      </svg>
      <Dica
        aberta={ponto != null}
        x={ponto?.x ?? 0}
        y={ponto?.y ?? 0}
        titulo={b.rotulos[i] ?? ''}
        linhas={[
          {
            rotulo: correnteDica ? `${L.comprado} ${b.rotuloParcial}` : L.comprado,
            valor: `R$ ${val(b.real[i] ?? 0)}`,
            classe: `st ${b.acima[i] ? 'ok' : 'warn'}`,
          },
          correnteDica && {
            rotulo: L.projecao,
            valor: `R$ ${val(proj)}`,
            classe: `lst ${b.acima[i] ? 'ok' : 'warn'}`,
          },
          { rotulo: L.orcado, valor: `R$ ${val(b.orcado[i] ?? 0)}`, classe: 'tk' },
        ]}
      />
    </>
  );
}

// ---------- sugestão de compra ----------

/**
 * Sugestão de compra, os mais urgentes (manual 5.11): linhas com filete; a crítica com fundo vermelho claro e
 * o nome e a quantidade em vermelho; a de atenção só com o filete e o motivo com o losango. A barrinha é o
 * estoque em dias contra o ideal, com o traço do mínimo. Embaixo, o resumo em quadros iguais.
 */
export function Sugestao({ b, telaDestino }: { b: BlocoSugestao; telaDestino?: string | null }) {
  const pct = (d: number) => `${Math.min(100, (d / (b.diasIdeal || 1)) * 100)}%`;
  return (
    <div className="vgx-sg">
      <div className="vgx-sg-cab" aria-hidden="true">
        {b.colunas.map((c) => (
          <span key={c}>{c}</span>
        ))}
      </div>
      <ul className="vgx-sg-l">
        {b.linhas.map((l) => {
          const c = classeDoStatus(l.status);
          const minimo = l.diasMinimo ?? b.diasMinimo;
          return (
            <li key={l.produto} className={c}>
              <div className="vgx-sg-p">
                <b>{l.produto}</b>
                <span className={`vgx-sg-chip ${c}`}>
                  <FormaStatus status={l.status} />
                  {l.motivo}
                </span>
              </div>
              <div className="vgx-sg-e" role="img" aria-label={`${b.colunas[1] ?? ''}: ${l.rotuloDias}`}>
                <div className="vgx-sg-tr">
                  <span className={c} style={{ width: pct(l.dias) }} />
                  {minimo != null && <i style={{ left: pct(minimo) }} />}
                </div>
                <em>{l.rotuloDias}</em>
              </div>
              <div className="vgx-sg-q">
                <b>{l.quantidade}</b>
                <span>{l.valor}</span>
              </div>
            </li>
          );
        })}
      </ul>
      <div className="vgx-sg-res">
        {b.resumo.map((r) => (
          <div key={r.texto} className={`vgx-sg-box ${classeDoStatus(r.status)}`}>
            <b>{r.numero}</b>
            <span>{r.texto}</span>
            {r.detalhe && <em>{r.detalhe}</em>}
          </div>
        ))}
      </div>
      {telaDestino && b.rotuloLink && (
        <LinkParaTela link={{ rotulo: b.rotuloLink, tela: telaDestino }} className="link vgx-sg-link" />
      )}
    </div>
  );
}
