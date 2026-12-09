import { useLargura } from '../../../charts/useLargura';
import type { CartaoRpCiclo } from '../../../contracts/receberPagar';
import { formatarRotulo } from '../../../format';
import '../../../components/padrao/Grafico.css';
import { ALTO_CICLO } from './medidas';
import './CicloDias.css';

type Hoje = CartaoRpCiclo['hoje'];

/**
 * Ciclo de caixa hoje, em dias (manual 6.11): uma régua por linha, numa escala de 0 ao fim arredondado,
 * com os trechos de `de` a `ate` da API; a régua de baixo, se for a do dinheiro preso, ganha os fios
 * tracejados até as pontas das réguas de cima que terminam no mesmo dia (com folga, a API não a manda). Os dias vão dentro das barras.
 */
export function CicloDias({ hoje }: { hoje: Hoje }) {
  const [ref, largura] = useLargura<HTMLDivElement>();
  return (
    <div className="vgx-ch rp-cc-ch" ref={ref}>
      {largura > 0 && hoje.linhas.length > 0 && <Desenho hoje={hoje} w={largura} />}
    </div>
  );
}

const ALTO_BARRA = 30;

function Desenho({ hoje, w }: { hoje: Hoje; w: number }) {
  const P = { l: 2, r: 12 };
  const linhas = hoje.linhas;
  const ys = linhas.map((_, k) => 26 + 62 * k);
  const ultimaY = ys[ys.length - 1]!;
  const H = Math.max(ALTO_CICLO, ultimaY + ALTO_BARRA + 50);
  const fim = Math.max(0, ...linhas.flatMap((l) => l.etapas.map((e) => e.ate)));
  const topoEscala = Math.ceil((fim + 4) / 10) * 10;
  const iw = w - P.l - P.r;
  const x = (v: number) => P.l + (v / topoEscala) * iw;
  const ticks = Array.from({ length: topoEscala / 10 + 1 }, (_, i) => i * 10);
  // fios da régua do dinheiro preso: em cada ponta, da régua de cima mais próxima que termina ali
  const ultima = linhas[linhas.length - 1]!;
  const fios =
    linhas.length > 1 && ultima.etapas.some((e) => e.tom === 'preso')
      ? ultima.etapas.flatMap((e) =>
          [e.de, e.ate].flatMap((v) => {
            const k = linhas
              .slice(0, -1)
              .map((l, i) => (l.etapas.some((o) => o.ate === v) ? i : -1))
              .filter((i) => i >= 0)
              .pop();
            return k == null ? [] : [{ v, y1: ys[k]! + ALTO_BARRA }];
          }),
        )
      : [];
  const aria = `${hoje.titulo}: ${linhas.map((l) => `${l.rotulo}: ${l.etapas.map((e) => e.rotulo).join(', ')}`).join('; ')}`;

  return (
    <svg width={w} height={H} viewBox={`0 0 ${w} ${H}`} role="img" aria-label={aria}>
      {ticks.map((t) => (
        <g key={t} className="vgx-grade">
          <line x1={x(t)} x2={x(t)} y1={ys[0]! - 4} y2={ultimaY + ALTO_BARRA + 4} />
          <text x={x(t)} y={H - 6} textAnchor={t === 0 ? 'start' : 'middle'}>
            {t === 0 ? '0' : formatarRotulo(t, 'dias')}
          </text>
        </g>
      ))}
      {linhas.map((l, k) => (
        <g key={k}>
          <text className="rp-cc-r" x={P.l} y={ys[k]! - 8}>
            {l.rotulo}
          </text>
          {l.etapas.map((e) => {
            const largura = x(e.ate) - x(e.de);
            return (
              <g key={`${e.tom}-${e.de}`}>
                <rect
                  className={`rp-cc-b ${e.tom}`}
                  x={x(e.de)}
                  y={ys[k]}
                  width={Math.max(0, largura - 1)}
                  height={ALTO_BARRA}
                  rx={3}
                />
                <text
                  className={`rp-cc-t ${e.tom}`}
                  x={(x(e.de) + x(e.ate)) / 2}
                  textAnchor="middle"
                  y={ys[k]! + ALTO_BARRA / 2 + 5}
                >
                  {largura < e.rotulo.length * 7 + 8 ? e.curto : e.rotulo}
                </text>
              </g>
            );
          })}
        </g>
      ))}
      {fios.map((f) => (
        <line key={f.v} className="rp-cc-guia" x1={x(f.v)} x2={x(f.v)} y1={f.y1} y2={ultimaY} />
      ))}
    </svg>
  );
}
