import { useRef, type CSSProperties } from 'react';
import { caber } from '../../../components/caber';
import { CartaoGrande, Leitura } from '../../../components/padrao/CartaoGrande';
import { ItemLegenda, LegendaGrafico } from '../../../components/padrao/LegendaGrafico';
import { Sinal } from '../../../components/padrao/Sinal';
import { Trechos } from '../../../components/Trechos';
import type { CartaoRpLados, LadoContas, MaioresSaldos } from '../../../contracts/receberPagar';
import { formatarMoeda, formatarPct, formatarValor } from '../../../format';
import { useLeque } from './medidas';
import '../../../components/padrao/BlocosLadoALado.css';
import '../../../components/padrao/Tabela.css';
import './ContasReceberPagar.css';

const cheio = (v: number) => formatarMoeda(v, { compacto: false });
// nos maiores saldos, sem o "R$" (a legenda diz "em R$"): "34 mil", "1,06 mi"
const semRs = (v: number) => formatarMoeda(v).replace('R$ ', '');

/**
 * Contas a receber e a pagar (manual 5.16 e 5.17): os dois lados no mesmo cartão, travados linha a linha
 * (subgrid de 6 linhas: cabeçalho · barra e leque · quadros · vencido total · leitura · maiores saldos).
 * Abaixo de 1300 px, empilham.
 */
export function ContasReceberPagar({ cartao: c }: { cartao: CartaoRpLados }) {
  return (
    <CartaoGrande
      titulo={c.titulo}
      largura={c.largura}
      explicacaoSimples={c.explicacaoSimples}
      textosDaCaixa={[c.explicacao]}
      regra={c.regra}
      telaDestino={c.telaDestino}
      status={c.status}
      className="rp-card rp-ld"
      id={c.id}
    >
      <div className="rp-ld-b">
        {c.lados.map((l) => (
          <Lado key={l.id} lado={l} />
        ))}
      </div>
    </CartaoGrande>
  );
}

function Lado({ lado: l }: { lado: LadoContas }) {
  const caixa = useRef<HTMLDivElement>(null);
  const barra = useRef<HTMLDivElement>(null);
  const quadros = useRef<HTMLDivElement>(null);
  const leque = useLeque(caixa, barra, quadros, l.faixas);
  const qs = l.faixas.filter((f) => f.quadro);
  const nv = l.faixas.filter((f) => f.vencido).length;
  const valores = qs.map((f) => formatarMoeda(f.valor));
  // todos os valores do lado no mesmo tamanho: o que cabe no mais comprido
  const car = caber('x'.repeat(Math.max(0, ...valores.map((v) => v.length))));

  return (
    <section className={`rp-lado rp-${l.id}`} aria-label={l.titulo}>
      <div className="vd-om-h rp-lado-h">
        <span className="vd-om-l rp-lado-t">{l.titulo}</span>
        <span className="rp-lado-tot">
          {l.alerta && (
            <span
              className={`rp-alerta t-${l.alerta.status === 'critico' ? 'crit' : 'warn'}`}
              title={l.alerta.dica ?? undefined}
            >
              <Sinal status={l.alerta.status} tamanho="texto" />
              {l.alerta.texto}
            </span>
          )}
          <span>{l.total}</span>
        </span>
      </div>

      <div className="rp-bl" ref={caixa}>
        <div
          className="rp-bar"
          ref={barra}
          role="img"
          aria-label={`${l.titulo} por idade: ${l.faixas.map((f) => `${f.rotulo} ${formatarMoeda(f.valor)}`).join(', ')}`}
        >
          {l.faixas
            .filter((f) => f.valor > 0)
            .map((f) => (
              <span
                key={f.id}
                className={`rp-seg ${f.tom}`}
                data-id={f.id}
                style={{ flexGrow: f.pct }}
                title={`${f.rotulo}: ${cheio(f.valor)}, ${f.pctTexto}`}
              >
                {!f.quadro && (
                  <em className={leque?.semTexto.includes(f.id) ? 'rp-sem-texto' : undefined}>
                    <b>{f.rotulo}</b> {formatarMoeda(f.valor)} · {f.pctCurto}
                  </em>
                )}
              </span>
            ))}
        </div>
        {leque && leque.faixas.length > 0 && (
          <svg
            className="rp-leque"
            aria-hidden="true"
            width={leque.largura}
            height={leque.alto}
            style={{ top: leque.topo }}
          >
            {leque.faixas.map((f) => (
              <path key={f.id} className={`rp-fx ${f.tom}`} d={f.d} />
            ))}
          </svg>
        )}
      </div>

      <div className="rp-qt" ref={quadros} style={{ '--rp-nq': qs.length, '--rp-nv': nv } as CSSProperties}>
        {qs.map((f, i) => (
          <div
            key={f.id}
            className={`rp-qi ${f.tom}${f.valor > 0 ? '' : ' zero'}`}
            data-id={f.id}
            title={`${f.rotulo}: ${cheio(f.valor)}, ${f.pctTexto}`}
          >
            <span className="rp-qi-l">{f.rotulo}</span>
            <div className="rp-qi-v">
              <b className="cabe" style={car}>
                {valores[i]}
              </b>
            </div>
            <em>{f.pctCurto}</em>
          </div>
        ))}
        <div className="rp-vt">
          <div className="rp-vt-t">
            <span className="rp-vt-l">{l.vencido.rotulo}</span>
            <span className="rp-vt-s">{l.vencido.texto}</span>
          </div>
          <div className="rp-vt-v">
            <b>{formatarValor(l.vencido.valor)}</b>
          </div>
        </div>
      </div>

      <Leitura className="rp-lado-l">
        <Trechos trechos={l.leitura} />
      </Leitura>
      <Maiores m={l.maiores} />
    </section>
  );
}

/** Maiores saldos: a linha com título vencido em vermelho claro, com filete e o vencido em vermelho. */
function Maiores({ m }: { m: MaioresSaldos }) {
  const temVencido = m.linhas.some((x) => x.vencido != null);
  return (
    <div className="rp-mx">
      <div className="vd-om-h">
        <span className="vd-om-l">{m.titulo}</span>
        <LegendaGrafico className="rp-mx-leg">
          <span className="rp-leg-txt">{m.legenda.unidade}</span>
          {temVencido && <ItemLegenda marca="rp-venc-q" nome={m.legenda.vencido} />}
        </LegendaGrafico>
      </div>
      <table className="vd-tb rp-tb">
        <thead>
          <tr>
            {m.colunas.map((cn, i) => (
              <th key={i} scope="col" className={i === 4 ? 'rp-pc' : undefined}>
                {cn}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {m.linhas.map((x) => (
            <tr key={x.nome} className={x.vencido != null ? 'rp-venc' : undefined}>
              <th scope="row">{x.nome}</th>
              {x.vencido != null ? (
                <td className="rp-tb-v">{semRs(x.vencido)}</td>
              ) : (
                <td className="vd-neutro">{m.vazio}</td>
              )}
              <td>{semRs(x.aVencer)}</td>
              <td className="rp-tb-t">{semRs(x.total)}</td>
              <td className="rp-pc">{formatarPct(x.pct, 1)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
