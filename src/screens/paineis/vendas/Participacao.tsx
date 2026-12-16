import { useLargura } from '../../../charts/useLargura';
import { CartaoGrande } from '../../../components/padrao/CartaoGrande';
import { Dica } from '../../../components/padrao/Dica';
import { useDicaPorPonto } from '../../../components/padrao/dicaPorPonto';
import { afastar } from '../../../components/padrao/geometria';
import type { CartaoVdParticipacao } from '../../../contracts/vendas';
import './Vendas.css';

// o número dentro do trecho só nas 3 maiores partes (manual 6.7)
const ROTULADAS = 3;

/**
 * Participação de cada linha nas vendas, mês a mês (manual 6.7): barras empilhadas de 0 a 100% em degradê de
 * cinza, a destacada (a primeira série) embaixo, no mais escuro; o número dentro das 3 maiores partes, só
 * onde cabe; à direita da última barra, o nome e o percentual de cada parte.
 */
export function Participacao({ cartao: c }: { cartao: CartaoVdParticipacao }) {
  const [ref, largura] = useLargura<HTMLDivElement>();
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
      className="vd-pt"
    >
      <div className="vgx-ch vd-pt-ch" ref={ref}>
        {largura > 0 && <DesenhoParticipacao c={c} w={largura} />}
      </div>
    </CartaoGrande>
  );
}

interface Trecho {
  k: number;
  de: number;
  ate: number;
  v: number;
}

/** Empilha os percentuais de um mês, de baixo para cima (só posição: os percentuais vêm prontos). */
const pilha = (valores: number[]): Trecho[] =>
  valores.reduce<Trecho[]>((acc, v, k) => {
    const de = acc[acc.length - 1]?.ate ?? 0;
    acc.push({ k, de, ate: de + v, v });
    return acc;
  }, []);

function DesenhoParticipacao({ c, w }: { c: CartaoVdParticipacao; w: number }) {
  const n = c.rotulos.length;
  const estreito = w < 620;
  const H = 260;
  const P = { l: 36, r: estreito ? 106 : 144, t: 8, b: 24 };
  const iw = w - P.l - P.r;
  const ih = H - P.t - P.b;
  const passo = iw / n;
  const bw = Math.max(8, Math.min(40, passo * 0.62));
  const x = (i: number) => P.l + i * passo + (passo - bw) / 2;
  const y = (v: number) => P.t + ih - (v / 100) * ih;
  const pilhas = c.rotulos.map((_, i) => pilha(c.series.map((s) => s.valores[i] ?? 0)));
  const ultima = pilhas[n - 1] ?? [];
  const rot = afastar(
    ultima.map((p) => ({ y: y((p.de + p.ate) / 2) + 4, texto: `${c.series[p.k]?.nome} ${p.v}%`, k: p.k })),
    // 18 px entre os nomes (13,5 px): não encostam (manual 6.7)
    18,
  );
  const rotuladas = Math.min(ROTULADAS, c.series.length);
  const cadaEixo = passo >= 44 ? 1 : passo >= 26 ? 2 : 4;
  const xs = c.rotulos.map((_, i) => x(i) + bw / 2);
  const { ponto, eventos } = useDicaPorPonto(xs);
  const i = ponto?.indice ?? 0;

  return (
    <>
      <svg
        width={w}
        height={H}
        viewBox={`0 0 ${w} ${H}`}
        role="img"
        aria-label={`${c.titulo}: ${c.series
          .map((s) => `${s.nome} de ${s.valores[0]}% para ${s.valores[n - 1]}%`)
          .join('; ')}`}
        {...eventos}
      >
        {[0, 50, 100].map((t) => (
          <g key={t} className="vgx-grade">
            <line x1={P.l} x2={P.l + iw} y1={y(t)} y2={y(t)} />
            <text x={P.l - 6} y={y(t) + 4} textAnchor="end">
              {t}%
            </text>
          </g>
        ))}
        {pilhas.map((pl, j) =>
          pl.map((p) => (
            <rect
              key={`${j}-${p.k}`}
              className={`vd-pt-s k${Math.min(p.k, 6)}`}
              x={x(j)}
              y={y(p.ate)}
              width={bw}
              height={Math.max(0, y(p.de) - y(p.ate))}
            />
          )),
        )}
        {bw >= 26 &&
          pilhas.map((pl, j) =>
            pl.slice(0, rotuladas).map(
              (p) =>
                y(p.de) - y(p.ate) >= 16 && (
                  <text
                    key={`n${j}-${p.k}`}
                    className={`vd-pt-in${p.k === 0 ? ' forte' : ''}`}
                    x={x(j) + bw / 2}
                    y={(y(p.de) + y(p.ate)) / 2 + 4.5}
                    textAnchor="middle"
                  >
                    {p.v}%
                  </text>
                ),
            ),
          )}
        {rot.map((r) => (
          <text
            key={`r${r.k}`}
            className={`vd-pt-r${r.k === 0 ? ' forte' : ''}`}
            x={x(n - 1) + bw + 10}
            y={r.y}
          >
            {r.texto}
          </text>
        ))}
        {c.rotulos.map(
          (r, j) =>
            j % cadaEixo === (n - 1) % cadaEixo && (
              <text key={`e${j}`} className="vgx-eixo" x={x(j) + bw / 2} y={H - 6} textAnchor="middle">
                {r}
              </text>
            ),
        )}
        {ponto && <line className="vgx-guia" x1={xs[i]} x2={xs[i]} y1={P.t} y2={y(0)} />}
      </svg>
      <Dica
        aberta={ponto != null}
        x={ponto?.x ?? 0}
        y={ponto?.y ?? 0}
        titulo={c.rotulos[i] ?? ''}
        linhas={c.series.map((s, k) => ({
          rotulo: s.nome,
          valor: `${s.valores[i] ?? 0}%`,
          classe: k === 0 ? 'real' : 'cinza',
        }))}
      />
    </>
  );
}
