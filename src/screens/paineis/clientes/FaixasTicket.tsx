import { useLargura } from '../../../charts/useLargura';
import { CartaoGrande, Leitura } from '../../../components/padrao/CartaoGrande';
import { Dica } from '../../../components/padrao/Dica';
import { LegendaGrafico } from '../../../components/padrao/LegendaGrafico';
import { Trechos } from '../../../components/Trechos';
import type { CartaoClFaixas } from '../../../contracts/clientes';
import { BarraComposta, Faixa } from './Composicao';
import { useDicaLivre } from './dicaLivre';
import { inteiro, reaisCurtos, reaisInteiros } from './formato';
import { altoDoPar, LARGO_PAR } from './par';
import { tonsDasFaixas, trechosDe } from './tons';
import './Clientes.css';

/**
 * Faturamento por faixa de ticket (o conceito da Inadimplência, manual 5.15): a barra dos atendimentos, as
 * faixas que ligam à barra do faturamento, o leque e os quadros de cada faixa (% do faturamento em
 * destaque, % dos atendimentos embaixo). Abaixo de 484 px de gráfico, quadros 2 × 2 e sem leque.
 */
export function FaixasTicket({ cartao: c }: { cartao: CartaoClFaixas }) {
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
      className="cl-card cl-fx-c cl-par"
      legenda={
        <LegendaGrafico>
          <span className="cl-leg-txt">{c.periodo}</span>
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

function Grafico({ c }: { c: CartaoClFaixas }) {
  const [ref, largura] = useLargura<HTMLDivElement>();
  return (
    <div className="vgx-ch cl-fx-ch" ref={ref}>
      {largura > 0 && c.faixas.length > 0 && <Desenho c={c} w={largura} />}
    </div>
  );
}

/** O nome da faixa quebra em duas linhas, no espaço mais perto do meio, quando não cabe (6,7 px por letra). */
function nomeEm(txt: string, largura: number): string[] {
  if (txt.length * 6.7 <= largura - 22) return [txt];
  const meio = txt.length / 2;
  let k = -1;
  for (let i = 0; i < txt.length; i++)
    if (txt[i] === ' ' && (k < 0 || Math.abs(i - meio) < Math.abs(k - meio))) k = i;
  return k < 0 ? [txt] : [txt.slice(0, k), txt.slice(k + 1)];
}

function Desenho({ c, w }: { c: CartaoClFaixas; w: number }) {
  const fx = c.faixas;
  const n = fx.length;
  const H = altoDoPar(w);
  const estreito = w < LARGO_PAR;
  const tons = tonsDasFaixas(n);
  const alto = 28;
  const y1 = 24;
  const y2 = y1 + alto + 66;
  const yq = y2 + alto + (estreito ? 18 : 24);
  const gap = 8;
  const colunas = estreito ? Math.min(2, n) : n;
  const linhasQ = Math.ceil(n / colunas);
  const wq = (w - gap * (colunas - 1)) / colunas;
  const hq = (H - yq - gap * (linhasQ - 1)) / linhasQ;
  const ta = trechosDe(
    fx.map((f) => f.atendimentos),
    0,
    w,
  );
  const tf = trechosDe(
    fx.map((f) => f.faturamento),
    0,
    w,
  );
  const quadro = (i: number) => {
    const col = i % colunas;
    const lin = Math.floor(i / colunas);
    return { de: col * (wq + gap), ate: col * (wq + gap) + wq, y: yq + lin * (hq + gap) };
  };
  const R = c.rotulos;
  const { alvo, eventos } = useDicaLivre((mx, my) => {
    const naBarra =
      my >= y1 - 2 && my <= y1 + alto + 2 ? ta : my >= y2 - 2 && my <= y2 + alto + 2 ? tf : null;
    let i = naBarra ? naBarra.findIndex((t) => mx >= t.de && mx <= t.ate) : -1;
    if (i < 0 && my >= yq)
      i = fx.findIndex((_, k) => {
        const q = quadro(k);
        return mx >= q.de && mx <= q.ate && my >= q.y && my <= q.y + hq;
      });
    return i < 0 ? null : i;
  });
  const f = alvo ? fx[alvo.item] : undefined;
  const yy = estreito ? [45, 62, 85, 101] : [66, 83, 110, 126];

  return (
    <>
      <svg
        width={w}
        height={H}
        viewBox={`0 0 ${w} ${H}`}
        role="img"
        aria-label={`${c.titulo}: ${fx
          .map(
            (ff) =>
              `${ff.rotulo}: ${ff.atendimentos}% ${R.dosAtendimentos} e ${ff.faturamento}% ${R.doFaturamento}`,
          )
          .join('; ')}`}
        {...eventos}
      >
        {ta.map((t, i) => (
          <Faixa key={`f${i}`} a={t} b={tf[i]!} y0={y1 + alto} y1={y2} tom={tons[i]!} />
        ))}
        {!estreito &&
          tf.map((t, i) => (
            <Faixa key={`l${i}`} a={t} b={quadro(i)} y0={y2 + alto} y1={yq} tom={tons[i]!} leque />
          ))}
        <text className="cl-ln-n" x={0} y={y1 - 8}>
          {c.barras.atendimentos.rotulo}
        </text>
        <text className="cl-ln-t" x={w} y={y1 - 8} textAnchor="end">
          {c.barras.atendimentos.total}
        </text>
        <BarraComposta
          pcts={fx.map((ff) => ff.atendimentos)}
          x0={0}
          largura={w}
          y={y1}
          alto={alto}
          tons={tons}
          aria={`${c.barras.atendimentos.rotulo}: ${fx.map((ff) => `${ff.rotulo} ${ff.atendimentos}%`).join(', ')}`}
        />
        <text className="cl-ln-n" x={0} y={y2 - 8}>
          {c.barras.faturamento.rotulo}
        </text>
        <text className="cl-ln-t" x={w} y={y2 - 8} textAnchor="end">
          {c.barras.faturamento.total}
        </text>
        <BarraComposta
          pcts={fx.map((ff) => ff.faturamento)}
          x0={0}
          largura={w}
          y={y2}
          alto={alto}
          tons={tons}
          aria={`${c.barras.faturamento.rotulo}: ${fx.map((ff) => `${ff.rotulo} ${ff.faturamento}%`).join(', ')}`}
        />
        {fx.map((ff, i) => {
          const q = quadro(i);
          const x0 = q.de + 12;
          const nome = estreito ? [ff.rotulo] : nomeEm(ff.rotulo, wq);
          return (
            <g key={`q${i}`} className="cl-fq">
              <rect className="cl-fq-r" x={q.de + 0.5} y={q.y + 0.5} width={wq - 1} height={hq - 1} rx={10} />
              <rect
                className={`cl-fq-f ${tons[i]}`}
                x={q.de}
                y={q.y + 12}
                width={3}
                height={Math.max(0, hq - 24)}
                rx={1.5}
              />
              {nome.map((ln, k) => (
                <text key={k} className="cl-fq-n" x={x0} y={q.y + (estreito ? 19 : 21) + k * 15}>
                  {ln}
                </text>
              ))}
              <text className="cl-fq-v" x={x0} y={q.y + yy[0]!}>
                {ff.faturamento}%
              </text>
              <text className="cl-fq-u2" x={x0} y={q.y + yy[1]!}>
                {R.doFaturamento}
              </text>
              <text className="cl-fq-v2" x={x0} y={q.y + yy[2]!}>
                {ff.atendimentos}%
              </text>
              <text className="cl-fq-u2" x={x0} y={q.y + yy[3]!}>
                {R.dosAtendimentos}
              </text>
            </g>
          );
        })}
      </svg>
      <Dica
        aberta={f != null}
        x={alvo?.x ?? 0}
        y={alvo?.y ?? 0}
        titulo={f?.rotulo ?? ''}
        linhas={
          f && alvo
            ? [
                {
                  rotulo: c.barras.atendimentos.rotulo,
                  valor: `${inteiro(f.qtd)} · ${f.atendimentos}%`,
                  classe: `cl-tom ${tons[alvo.item]}`,
                },
                {
                  rotulo: c.barras.faturamento.rotulo,
                  valor: `${reaisCurtos(f.valor, 1)} · ${f.faturamento}%`,
                  classe: 'dica0',
                },
                { rotulo: R.ticket, valor: reaisInteiros(f.ticket), classe: 'dica0' },
              ]
            : []
        }
      />
    </>
  );
}
