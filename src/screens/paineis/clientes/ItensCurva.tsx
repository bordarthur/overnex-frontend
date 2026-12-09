import { useEffect, useRef, useState } from 'react';
import { CartaoGrande, Leitura } from '../../../components/padrao/CartaoGrande';
import { pontosDe } from '../../../components/padrao/geometria';
import { Sinal } from '../../../components/padrao/Sinal';
import { classeDoStatus } from '../../../components/padrao/status';
import { Segmentado } from '../../../components/Segmentado';
import { Trechos } from '../../../components/Trechos';
import type { CartaoClItens, ItemCurva } from '../../../contracts/clientes';
import { formatarRotulo } from '../../../format';
import { useCurvaEscolhida } from './curvaEscolhida';
import { inteiro, pctComSinal, reaisCurtos } from './formato';
import '../../../components/padrao/Tabela.css';
import './Clientes.css';

// classe de cada uma das sete colunas, na ordem: #, Item, Receita, Acumulado, Margem, 12 meses, vs 3 meses
const CLASSES = ['cl-tb-r', 'cl-tb-i', 'cl-tb-rec', 'cl-tb-ac', 'cl-tb-m', 'cl-tb-g', 'cl-tb-d'];

/**
 * Itens da curva: a lista de ação da Curva ABC, com a chave das curvas (a ordem de cada uma vem pronta),
 * a receita com a barrinha, o acumulado, a margem, o minigráfico de 12 meses e a variação contra os 3
 * meses anteriores. Linha com alerta: filete e losango, com o motivo embaixo do nome. Mostra as primeiras
 * linhas e o "Ver todos"; os quadros da Curva ABC trocam a curva e rolam até aqui.
 */
export function ItensCurva({ cartao: c }: { cartao: CartaoClItens }) {
  const escolha = useCurvaEscolhida();
  const [local, setLocal] = useState<string | null>(null);
  const [tudo, setTudo] = useState(false);
  const pedida = escolha?.curva ?? local;
  const cv = c.curvas.find((x) => x.id === pedida) ?? c.curvas[0];
  const ancora = useRef<HTMLDivElement>(null);
  const pedido = escolha?.pedido ?? 0;

  // ver todos volta ao começo quando a curva muda
  const [curvaDoTudo, setCurvaDoTudo] = useState(cv?.id);
  if (curvaDoTudo !== cv?.id) {
    setCurvaDoTudo(cv?.id);
    setTudo(false);
  }

  useEffect(() => {
    if (pedido > 0) ancora.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
  }, [pedido]);

  if (!cv) return null;
  const escolher = (id: string) => (escolha ? escolha.escolher(id) : setLocal(id));
  const maxR = Math.max(...cv.linhas.map((l) => l.receita), 0) || 1;
  const lista = tudo ? cv.linhas : cv.linhas.slice(0, c.primeiras);
  const temMais = cv.verTodos != null && cv.linhas.length > c.primeiras;

  return (
    <div ref={ancora} className="cl-it-ancora">
      <CartaoGrande
        titulo={cv.titulo}
        explicacaoSimples={c.explicacaoSimples}
        textosDaCaixa={[c.explicacao]}
        regra={c.regra}
        telaDestino={c.telaDestino}
        status={c.status}
        id={c.id}
        className="cl-card cl-it"
        controle={
          c.curvas.length > 1 && (
            <Segmentado
              rotulo={c.rotuloChave}
              opcoes={c.curvas.map((x) => ({ id: x.id, rotulo: x.opcao }))}
              valor={cv.id}
              onMudar={escolher}
            />
          )
        }
      >
        <div className="cl-it-b">
          <div className="cl-it-sub">
            <span>
              <b>{cv.acao}</b> · {cv.resumo}
            </span>
            {c.periodo && <span>{c.periodo}</span>}
          </div>
          <div className="cl-tb-w">
            <table className="vd-tb cl-tb">
              <thead>
                <tr>
                  {c.colunas.map((col, i) => (
                    <th key={i} scope="col" className={CLASSES[i]}>
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {lista.map((it) => (
                  <LinhaItem key={`${it.rank}-${it.nome}`} it={it} maxR={maxR} />
                ))}
              </tbody>
            </table>
          </div>
          {temMais && (
            <button type="button" className="cl-mais" aria-expanded={tudo} onClick={() => setTudo((t) => !t)}>
              {tudo ? c.verMenos : cv.verTodos}
            </button>
          )}
          {cv.leitura.length > 0 && (
            <Leitura>
              <Trechos trechos={cv.leitura} />
            </Leitura>
          )}
        </div>
      </CartaoGrande>
    </div>
  );
}

function LinhaItem({ it, maxR }: { it: ItemCurva; maxR: number }) {
  const st = it.status ? classeDoStatus(it.status) : null;
  return (
    <tr className={st ? `st-${st}` : undefined}>
      <td className="cl-tb-r">{it.rank}</td>
      <th scope="row" className="cl-tb-i">
        <span className="cl-tb-n">{it.nome}</span>
        <span className="cl-tb-s">
          {it.linha}
          {it.mudou && <span className="cl-tb-mud"> · {it.mudou}</span>}
          {it.status && it.motivo && (
            <span className={`cl-tb-mot t-${st}`}>
              <Sinal status={it.status} tamanho="texto" />
              {it.motivo}
            </span>
          )}
        </span>
      </th>
      <td className="cl-tb-rec">
        <span className="vd-tb-part">
          <span className="vd-tb-pb cl-tb-pb" aria-hidden="true">
            <i style={{ width: `${Math.max(1, (it.receita / maxR) * 100)}%` }} />
          </span>
          <span className="cl-tb-rv">{reaisCurtos(it.receita)}</span>
        </span>
      </td>
      <td className="cl-tb-ac">{inteiro(it.acum)}%</td>
      <td className="cl-tb-m">{it.margem == null ? '—' : formatarRotulo(it.margem, 'pct', 1)}</td>
      <td className="cl-tb-g">{it.serie.length > 1 && <Minigrafico serie={it.serie} />}</td>
      <td className="cl-tb-d">
        {it.vs3 == null ? (
          <span className="vd-neutro">{it.semVenda ?? '—'}</span>
        ) : (
          <span className={it.vs3 > 0 ? 't-ok' : it.vs3 < 0 ? 't-crit' : 'vd-neutro'}>
            {it.vs3 > 0 ? '▲ ' : it.vs3 < 0 ? '▼ ' : ''}
            {pctComSinal(it.vs3)}
          </span>
        )}
      </td>
    </tr>
  );
}

/** Minigráfico de 12 meses do item: linha preta fina e o último ponto. */
function Minigrafico({ serie }: { serie: number[] }) {
  const W = 92;
  const H = 26;
  const lo = Math.min(...serie);
  const hi = Math.max(...serie);
  const sp = hi - lo || 1;
  const pts = serie.map((v, i): [number, number] => [
    2 + (i * (W - 8)) / (serie.length - 1),
    H - 4 - ((v - lo) / sp) * (H - 8),
  ]);
  const [ux, uy] = pts[pts.length - 1]!;
  return (
    <svg className="cl-mg" width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
      <polyline points={pontosDe(pts)} />
      <circle cx={ux} cy={uy} r={2.6} />
    </svg>
  );
}
