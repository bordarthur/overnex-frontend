import { useState } from 'react';
import type { CaixaProximosDias } from '../../contracts/padrao';
import { useLargura } from '../../charts/useLargura';
import { formatarMoeda, formatarValor, MENOS } from '../../format';
import { STATUS } from '../../theme/status';
import { Segmentado } from '../Segmentado';
import { CartaoGrande } from './CartaoGrande';
import { empilhar } from './geometria';
import { PadraoListrado } from './Listrado';
import { useIdListrado } from './idListrado';
import './Grafico.css';
import './CascataCaixa.css';

interface Props {
  cartao: CaixaProximosDias;
  /** colunas da grade de 12 (nos painéis); na seção da Visão geral, sem ela */
  largura?: number;
  /** classe a mais no cartão (`rp-cx` em Receber e pagar) */
  className?: string;
}

/** Um degrau da cascata: o nome (na legenda, no eixo e no eixo curto do celular), o valor e o tipo. */
interface Passo {
  rotulo: string;
  curto: string;
  mini: string;
  v: number;
  tipo: 'base' | 'entra' | 'entra proj' | 'sai' | 'sai proj' | 'fim';
}

/**
 * Caixa nos próximos dias em cascata vertical (manual 11: a mesma na Visão geral, `vgx-janelas`, e em
 * Receber e pagar, `rp-cascata`). Uma janela por vez (chave 7 · 15 · 30 dias) e um modo por vez ("Só o
 * lançado", "Com a projeção"): saldo de hoje → + a receber → (+ vendas novas) → − a pagar → (− contas a
 * lançar) → caixa no fim. As barras só empilham o que veio; o fim de cada janela, com o status, vem pronto
 * da API. O sinal do canto é o do fim da janela e do modo escolhidos.
 */
export function CascataCaixa({ cartao, largura, className = '' }: Props) {
  const [janela, setJanela] = useState(cartao.janelaPadrao ?? cartao.janelas.length - 1);
  const [modo, setModo] = useState(cartao.modos[0]?.id ?? '');
  const j = cartao.janelas[janela] ?? cartao.janelas[cartao.janelas.length - 1];
  const m = cartao.modos.find((x) => x.id === modo) ?? cartao.modos[0];
  if (!j) return null;
  const fim = j.fim[m?.id ?? ''] ?? Object.values(j.fim)[0];
  const L = cartao.legenda;

  const passos: Passo[] = [];
  if (cartao.saldo)
    passos.push({
      rotulo: L.saldo ?? '',
      curto: L.saldo ?? '',
      mini: 'Hoje',
      v: cartao.saldo.valor,
      tipo: 'base',
    });
  passos.push({ rotulo: L.receber, curto: L.receber, mini: 'Entra', v: j.receber.valor, tipo: 'entra' });
  if (m?.comNovas && j.novas)
    passos.push({
      rotulo: L.novas ?? '',
      curto: 'Vendas novas',
      mini: 'Novas',
      v: j.novas.valor,
      tipo: 'entra proj',
    });
  passos.push({ rotulo: L.pagar, curto: L.pagar, mini: 'Sai', v: -j.pagar.valor, tipo: 'sai' });
  if (m?.comFalta)
    passos.push({
      rotulo: L.falta,
      curto: 'Contas a lançar',
      mini: 'A lançar',
      v: -j.falta.valor,
      tipo: 'sai proj',
    });
  if (fim)
    passos.push({
      rotulo: `${fim.texto} (${j.ate})`,
      curto: `Caixa ${j.ate}`,
      mini: 'Fim',
      v: fim.valor.valor,
      tipo: 'fim',
    });

  return (
    <CartaoGrande
      id={cartao.id}
      titulo={cartao.titulo}
      largura={largura}
      className={`vgx-jn ${className}`.trim()}
      explicacaoSimples={cartao.explicacaoSimples}
      textosDaCaixa={[cartao.subtitulo, cartao.explicacao, cartao.nota]}
      regra={cartao.regra}
      telaDestino={cartao.telaDestino}
      status={fim?.status}
      controle={
        <div className="vgx-jn-ctl">
          <Segmentado
            rotulo="Janela"
            opcoes={cartao.janelas.map((x, i) => ({ id: String(i), rotulo: x.titulo }))}
            valor={String(janela)}
            onMudar={(v) => setJanela(Number(v))}
          />
          {cartao.modos.length > 1 && (
            <Segmentado rotulo="Contas consideradas" opcoes={cartao.modos} valor={modo} onMudar={setModo} />
          )}
        </div>
      }
    >
      <div className="vgx-jn-g">
        <GraficoCascata
          passos={passos}
          minimo={cartao.minimo}
          classeFim={fim?.status ? STATUS[fim.status].classe : ''}
        />
        {fim && (
          <div className={`vgx-jn-fim${fim.status ? ` t-${STATUS[fim.status].classe}` : ''}`}>
            <span>{`Caixa ${j.ate}`}</span>
            <b>{formatarValor(fim.valor)}</b>
            {m && <em>{m.rotulo}</em>}
          </div>
        )}
      </div>
    </CartaoGrande>
  );
}

const ALTURA = 230;
const P = { l: 8, r: 8, t: 34, b: 40 };

/** Valor da barra, em R$ compacto, sem sinal (o sinal vai na frente do texto). */
const valorDa = (v: number) => formatarMoeda(Math.abs(v));

function GraficoCascata({
  passos,
  minimo,
  classeFim,
}: {
  passos: Passo[];
  minimo: CaixaProximosDias['minimo'];
  classeFim: string;
}) {
  const [ref, w] = useLargura<HTMLDivElement>();
  const lstEntra = useIdListrado('entra');
  const lstSai = useIdListrado('sai');
  const rotuloAria = passos.map((p) => `${p.rotulo}: ${p.v < 0 ? 'menos ' : ''}${valorDa(p.v)}`).join('; ');

  // a cascata só empilha: cada barra começa onde a anterior terminou; o saldo e o fim, do zero
  const barras = empilhar(passos, (p) => p.tipo === 'base' || p.tipo === 'fim');

  let desenho = null;
  if (w > 0 && barras.length > 0) {
    const n = barras.length;
    const iw = w - P.l - P.r;
    const ih = ALTURA - P.t - P.b;
    const hi = Math.max(...barras.map((b) => Math.max(b.de, b.ate)), minimo?.valor ?? 0) * 1.12 || 1;
    const lo = Math.min(0, ...barras.map((b) => Math.min(b.de, b.ate)));
    const y = (v: number) => P.t + ih - ((v - lo) / (hi - lo)) * ih;
    // barras juntas: vão pequeno entre elas e o grupo centrado (não espalha pela largura toda)
    const passo = Math.max(8, Math.min(iw / n, 128));
    const vao = Math.min(10, passo * 0.12);
    const bw = Math.max(2, passo - vao);
    const x0 = P.l + Math.max(0, (iw - passo * n) / 2);
    const x = (i: number) => x0 + i * passo + vao / 2;
    const xFim = x0 + passo * n;
    // celular: rótulos curtos e valores sem o "R$"
    const estreito = passo < 84;
    const valTela = (v: number) => (estreito ? valorDa(v).replace('R$ ', '') : valorDa(v));
    desenho = (
      <svg width={w} height={ALTURA} viewBox={`0 0 ${w} ${ALTURA}`} role="img" aria-label={rotuloAria}>
        <PadraoListrado id={lstEntra.id} tipo="entra" />
        <PadraoListrado id={lstSai.id} tipo="sai" />
        <line className="vgx-base" x1={x0} x2={xFim} y1={y(0)} y2={y(0)} />
        {minimo && (
          <g className="vgx-jn-min">
            <line x1={x0} x2={xFim} y1={y(minimo.valor)} y2={y(minimo.valor)} />
          </g>
        )}
        {barras.map((b, i) => {
          const sinal = b.tipo.startsWith('entra') ? '+' : b.v < 0 ? MENOS : '';
          const anterior = barras[i - 1];
          return (
            <g key={`${b.tipo}-${i}`}>
              {anterior && (
                <line className="vgx-jn-liga" x1={x(i - 1) + bw} x2={x(i)} y1={y(b.de)} y2={y(b.de)} />
              )}
              <rect
                className={`vgx-jn-b ${b.tipo}${b.tipo === 'fim' && classeFim ? ` ${classeFim}` : ''}`}
                x={x(i)}
                y={y(Math.max(b.de, b.ate))}
                width={bw}
                height={Math.max(2, Math.abs(y(b.de) - y(b.ate)))}
                rx={3}
                // o CSS da barra pinta o fill; o listrado vai no estilo para ganhar dele
                style={
                  b.tipo === 'entra proj'
                    ? { fill: lstEntra.url }
                    : b.tipo === 'sai proj'
                      ? { fill: lstSai.url }
                      : undefined
                }
              />
              <text
                className={`vgx-jn-v ${b.tipo}${estreito ? ' pq' : ''}`}
                x={x(i) + bw / 2}
                y={y(Math.max(b.de, b.ate)) - 7}
                textAnchor="middle"
              >
                {`${sinal}${estreito ? '' : ' '}${valTela(b.v)}`.trim()}
              </text>
              <text className="vgx-jn-r" x={x(i) + bw / 2} y={ALTURA - 20} textAnchor="middle">
                {estreito ? b.mini : b.curto}
              </text>
            </g>
          );
        })}
        {/* legenda do caixa mínimo no alto, fora das barras */}
        {minimo && (
          <g className="vgx-jn-min">
            <line x1={x0} x2={x0 + 18} y1={10} y2={10} />
            <text className="vgx-jn-mint" x={x0 + 24} y={14}>
              {minimo.rotulo}
            </text>
          </g>
        )}
      </svg>
    );
  }

  return (
    <div className="vgx-ch vgx-jn-ch" ref={ref}>
      {desenho}
    </div>
  );
}
