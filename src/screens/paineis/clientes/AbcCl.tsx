import type { ReactNode } from 'react';
import { useLargura } from '../../../charts/useLargura';
import { Bloco, BlocosLadoALado } from '../../../components/padrao/BlocosLadoALado';
import { CartaoGrande } from '../../../components/padrao/CartaoGrande';
import { Dica } from '../../../components/padrao/Dica';
import { pontosDe } from '../../../components/padrao/geometria';
import { ItemLegenda, LegendaGrafico } from '../../../components/padrao/LegendaGrafico';
import { Trechos } from '../../../components/Trechos';
import type { CartaoClAbc } from '../../../contracts/clientes';
import { BarraComposta, Faixa } from './Composicao';
import { useDicaLivre } from './dicaLivre';
import { useCurvaEscolhida } from './curvaEscolhida';
import { inteiro, reaisCurtos } from './formato';
import { tonsDasCurvas, trechosDe, type Tom } from './tons';
import './Clientes.css';

const ALTO = 262;
const CHAVES = { itens: 'pctItens', receita: 'pctReceita', margem: 'pctMargem' } as const;

/**
 * Curva ABC dos itens: o peso de cada curva em itens, receita e margem (três barras ligadas por faixas),
 * cada item do que mais vende ao que menos vende com a receita acumulada, e os quadros A, B e C, que
 * abrem a lista da curva logo abaixo quando a tela tem essa lista (Clientes; a Carteira não tem). Cada
 * curva tem a mesma cor em tudo: barras, itens, quadros, legenda e dica.
 */
export function AbcCl({ cartao: c }: { cartao: CartaoClAbc }) {
  const tons = tonsDasCurvas(c.classes.length);
  const escolha = useCurvaEscolhida();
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
      className="cl-card cl-abc"
      legenda={
        <LegendaGrafico>
          {c.classes.map((k, i) => (
            <ItemLegenda key={k.id} marca={`cl-tom-q ${tons[i]}`} nome={k.nome} />
          ))}
          {c.pareto.receitas.length > 0 && <ItemLegenda marca="real" nome={c.rotulos.acumulado} />}
        </LegendaGrafico>
      }
    >
      <div className="cl-abc-c">
        <BlocosLadoALado className="cl-abc-b">
          <Bloco
            titulo={c.blocos.peso.titulo}
            apoio={c.blocos.peso.apoio}
            leitura={c.blocos.peso.leitura.length > 0 && <Trechos trechos={c.blocos.peso.leitura} />}
          >
            <Grafico classe="cl-peso-ch" desenho={(w) => <Peso c={c} tons={tons} w={w} />} />
          </Bloco>
          <Bloco
            titulo={c.blocos.itens.titulo}
            apoio={c.blocos.itens.apoio}
            leitura={c.blocos.itens.leitura.length > 0 && <Trechos trechos={c.blocos.itens.leitura} />}
          >
            <Grafico
              classe="cl-par-ch"
              desenho={(w) => (c.pareto.receitas.length > 0 ? <Pareto c={c} tons={tons} w={w} /> : null)}
            />
          </Bloco>
        </BlocosLadoALado>
        <div className="cl-q">
          {c.classes.map((k, i) => {
            const conteudo = (
              <>
                <span className="cl-q-h">
                  <b>{k.nome}</b>
                  <span>{k.acao}</span>
                </span>
                <span className="cl-q-v">{k.rotuloItens}</span>
                <span className="cl-q-n">
                  <span>
                    <small>{c.rotulos.itens}</small>
                    <b>{k.pctItens}%</b>
                  </span>
                  <span>
                    <small>{c.rotulos.receita}</small>
                    <b>{k.pctReceita}%</b>
                  </span>
                  {k.pctMargem != null && (
                    <span>
                      <small>{c.rotulos.margem}</small>
                      <b>{k.pctMargem}%</b>
                    </span>
                  )}
                </span>
                <span className="cl-q-t">{k.texto}</span>
                {k.mudou && <span className="cl-q-m">{k.mudou}</span>}
              </>
            );
            // sem a lista da curva na tela (a Curva ABC de clientes, na Carteira), o quadro não abre nada
            // e o `link` que a API manda não aparece
            if (!escolha)
              return (
                <div key={k.id} className={`cl-q-i ${tons[i]}`}>
                  {conteudo}
                </div>
              );
            return (
              <button
                key={k.id}
                type="button"
                className={`cl-q-i abre ${tons[i]}`}
                aria-label={`${k.link}: ${k.nome}`}
                onClick={() => escolha.escolher(k.id, true)}
              >
                {conteudo}
                <span className="cl-q-go">{k.link} ↓</span>
              </button>
            );
          })}
        </div>
      </div>
    </CartaoGrande>
  );
}

function Grafico({ classe, desenho }: { classe: string; desenho: (w: number) => ReactNode }) {
  const [ref, largura] = useLargura<HTMLDivElement>();
  return (
    <div className={`vgx-ch ${classe}`} ref={ref}>
      {largura > 0 && desenho(largura)}
    </div>
  );
}

/** Itens → receita → margem: três barras com as curvas, ligadas por faixas. */
function Peso({ c, tons, w }: { c: CartaoClAbc; tons: Tom[]; w: number }) {
  const H = ALTO;
  const L = 106; // coluna dos nomes ("Margem bruta" cabe)
  const larg = w - L;
  const alto = 34;
  // três barras (itens, receita, margem) ou duas, quando a fonte não tem custo e a margem não vem
  const n = c.linhas.length;
  const vao = n > 1 ? (H - n * alto - 6) / (n - 1) : 0;
  const ys = c.linhas.map((_, r) => 2 + r * (alto + vao));
  const pcts = c.linhas.map((ln) => c.classes.map((k) => k[CHAVES[ln.id]] ?? 0));
  const barras = pcts.map((p) => trechosDe(p, L, larg));
  const { alvo, eventos } = useDicaLivre((mx, my) => {
    const r = ys.findIndex((y0) => my >= y0 - 4 && my <= y0 + alto + 4);
    if (r < 0 || mx < L) return null;
    const i = barras[r]!.findIndex((t) => mx >= t.de && mx <= t.ate);
    return i < 0 ? null : i;
  });
  const k = alvo ? c.classes[alvo.item] : undefined;
  return (
    <>
      <svg
        width={w}
        height={H}
        viewBox={`0 0 ${w} ${H}`}
        role="img"
        aria-label={`${c.blocos.peso.titulo}: ${c.classes
          .map(
            (kk) =>
              `${kk.nome}: ${kk.pctItens}% ${c.rotulos.itens.toLowerCase()}, ${kk.pctReceita}% ${c.rotulos.receita.toLowerCase()}${
                kk.pctMargem != null ? `, ${kk.pctMargem}% ${c.rotulos.margem.toLowerCase()}` : ''
              }`,
          )
          .join('; ')}`}
        {...eventos}
      >
        {barras
          .slice(0, -1)
          .map((b, r) =>
            b.map((t, i) => (
              <Faixa
                key={`${r}-${i}`}
                a={t}
                b={barras[r + 1]![i]!}
                y0={ys[r]! + alto}
                y1={ys[r + 1]!}
                tom={tons[i]!}
              />
            )),
          )}
        {c.linhas.map((ln, r) => (
          <g key={ln.id}>
            <text className="cl-ln-n" x={0} y={ys[r]! + 15}>
              {ln.rotulo}
            </text>
            <text className="cl-ln-t" x={0} y={ys[r]! + 32}>
              {ln.total}
            </text>
            <BarraComposta
              pcts={pcts[r]!}
              x0={L}
              largura={larg}
              y={ys[r]!}
              alto={alto}
              tons={tons}
              aria={`${ln.rotulo}: ${c.classes.map((kk, i) => `${kk.id} ${pcts[r]![i]}%`).join(', ')}`}
            />
          </g>
        ))}
      </svg>
      <Dica
        aberta={k != null}
        x={alvo?.x ?? 0}
        y={alvo?.y ?? 0}
        titulo={k ? `${k.nome} · ${k.acao}` : ''}
        linhas={
          k && alvo
            ? [
                { rotulo: k.rotuloItens, valor: `${k.pctItens}%`, classe: `cl-tom ${tons[alvo.item]}` },
                { rotulo: c.rotulos.receita, valor: `${k.pctReceita}%`, classe: 'dica0' },
                ...(k.pctMargem != null
                  ? [{ rotulo: c.rotulos.margem, valor: `${k.pctMargem}%`, classe: 'dica0' }]
                  : []),
              ]
            : []
        }
      />
    </>
  );
}

/**
 * O rótulo inteiro da zona ("A · 214 clientes") cabe entre os cortes sem encostar no da zona seguinte
 * (Poppins 600 13px: cerca de 7,4 px por letra, mais o recuo de 6 e um vão)? Se não, fica só a letra.
 */
const cabeNaZona = (zona: string, largura: number) => zona.length * 7.4 + 14 <= largura;

/** Cada item, do que mais vende ao que menos vende: uma barra por item e a linha da receita acumulada. */
function Pareto({ c, tons, w }: { c: CartaoClAbc; tons: Tom[]; w: number }) {
  const p = c.pareto;
  const n = p.receitas.length;
  const H = ALTO;
  const P = { l: 4, r: 44, t: 34, b: 24 };
  const iw = w - P.l - P.r;
  const ih = H - P.t - P.b;
  const passo = iw / n;
  const maxR = Math.max(...p.receitas) * 1.04 || 1;
  const x = (i: number) => P.l + i * passo;
  const yR = (v: number) => P.t + ih - (v / maxR) * ih;
  const yP = (v: number) => P.t + ih - (v / 100) * ih;
  const y0 = P.t + ih;
  const linha: [number, number][] = [
    [x(0), yP(0)],
    ...p.acumulado.map((v, i): [number, number] => [x(i + 1), yP(v)]),
  ];
  const cortes = p.cortes
    .filter((k) => k.apos > 0 && k.apos <= n)
    .map((k) => ({ ...k, x: x(k.apos), y: yP(p.acumulado[k.apos - 1] ?? 0) }));
  // as zonas de cada curva, entre os cortes
  const limites = [P.l, ...cortes.map((k) => k.x), P.l + iw];
  const tomDe = new Map(c.classes.map((k, i) => [k.id, tons[i]!]));
  const nomeDe = new Map(c.classes.map((k) => [k.id, k.nome]));
  // retângulos de cada item agrupados por curva (um <path> por curva: centenas de itens sem pesar o DOM)
  const caminho = (id: string) =>
    p.receitas
      .map((r, i) =>
        p.classes[i] === id
          ? `M${x(i).toFixed(2)},${y0.toFixed(2)}V${yR(r).toFixed(2)}h${Math.max(0.6, passo * 0.82).toFixed(2)}V${y0.toFixed(2)}Z`
          : '',
      )
      .join('');
  const d = p.destaque && p.destaque.apos > 0 && p.destaque.apos <= n ? p.destaque : null;
  const { alvo, eventos } = useDicaLivre((mx) => {
    if (mx < P.l || mx > P.l + iw) return null;
    return Math.max(0, Math.min(n - 1, Math.floor((mx - P.l) / passo)));
  });
  const i = alvo?.item;
  return (
    <>
      <svg
        width={w}
        height={H}
        viewBox={`0 0 ${w} ${H}`}
        role="img"
        aria-label={`${c.blocos.itens.titulo} (${inteiro(n)}); ${c.rotulos.acumulado.toLowerCase()}: ${cortes
          .map((k) => `${k.rotulo} em ${inteiro(k.apos)}`)
          .join(', ')}`}
        {...eventos}
      >
        {[0, 50, 100].map((t) => (
          <g key={t} className="vgx-grade">
            <line x1={P.l} x2={P.l + iw} y1={yP(t)} y2={yP(t)} />
            <text x={P.l + iw + 8} y={yP(t) + 4}>
              {t}%
            </text>
          </g>
        ))}
        {c.classes.map((k) => (
          <path key={k.id} className={`cl-item ${tomDe.get(k.id)}`} d={caminho(k.id)} />
        ))}
        <line className="vgx-base" x1={P.l} x2={P.l + iw} y1={y0} y2={y0} />
        {cortes.map((k) => (
          <line key={`c${k.apos}`} className="cl-corte" x1={k.x} x2={k.x} y1={P.t - 6} y2={y0} />
        ))}
        {c.classes.map((k, z) => {
          const de = limites[z];
          const ate = limites[z + 1];
          if (de == null || ate == null) return null;
          return (
            <text key={`z${k.id}`} className={`cl-zona${z === 0 ? ' forte' : ''}`} x={de + 6} y={P.t - 14}>
              {cabeNaZona(k.zona, ate - de) ? k.zona : k.id}
            </text>
          );
        })}
        <polyline className="cl-l-acum" points={pontosDe(linha)} />
        {cortes.map((k) => (
          <g key={`p${k.apos}`}>
            <circle className="cl-p-corte" cx={k.x} cy={k.y} r={4.5} />
            <text className="cl-corte-t" x={k.x + 8} y={k.y + 17}>
              {k.rotulo}
            </text>
          </g>
        ))}
        {d && (
          <g>
            <circle className="cl-p-dez" cx={x(d.apos)} cy={yP(p.acumulado[d.apos - 1] ?? 0)} r={3.5} />
            <text className="cl-dez-t" x={x(d.apos) + 9} y={yP(p.acumulado[d.apos - 1] ?? 0) + 4}>
              {d.rotulo}
            </text>
          </g>
        )}
        {i != null && (
          <line className="vgx-guia" x1={x(i) + passo / 2} x2={x(i) + passo / 2} y1={P.t} y2={y0} />
        )}
      </svg>
      <Dica
        aberta={i != null}
        x={alvo?.x ?? 0}
        y={alvo?.y ?? 0}
        titulo={i != null ? `${i + 1}º · ${p.nomes[i] ?? ''}` : ''}
        linhas={
          i != null
            ? [
                {
                  rotulo: c.rotulos.receitaItem,
                  valor: reaisCurtos(p.receitas[i] ?? 0),
                  classe: `cl-tom ${tomDe.get(p.classes[i] ?? '') ?? ''}`,
                },
                { rotulo: c.rotulos.acumulado, valor: `${inteiro(p.acumulado[i] ?? 0)}%`, classe: 'cl-acum' },
                { rotulo: nomeDe.get(p.classes[i] ?? '') ?? '', valor: '', classe: 'dica' },
              ]
            : []
        }
      />
    </>
  );
}
