import { Legenda } from '../../components/Legenda';
import { useMemo, useState, type MouseEvent } from 'react';
import { IconeStatus } from '../../components/Pill';
import { Trechos } from '../../components/Trechos';
import { Grafico } from '../../charts/Grafico';
import type {
  AberturaLista,
  BlocoAbertura,
  CartaoLista,
  ColunaLista,
  LinhaLista,
} from '../../contracts/painel';
import { formatarExibicao, formatarValor, semAcento } from '../../format';
import { STATUS } from '../../theme/status';
import { CaixaCartao } from './CaixaCartao';
import { ConteudoCelula } from './Celula';
import { classeCelula, classeColuna } from './classeCelula';
import { useSegmento } from './consultaPainel';
import { LinkParaTela } from './LinkParaTela';
import { ordenarPor, proximaOrdem, type OrdemTabela } from './ordenarTabela';
import { BarraTabela, CabecalhoOrdenavel } from './partesTabela';
import './Lista.css';
import './Segmentos.css';

const contar = (n: number) => formatarValor({ valor: n, unidade: 'qtd' });

/**
 * Lista com busca, filtros, ordenação pelo cabeçalho, "Mostrar mais" e a linha que abre na própria
 * tabela, uma por vez (Carteira de clientes). Ligada a uma Matriz RFV (`segmento`), mostra só o
 * segmento escolhido nela, com o chip para tirar o filtro. O front só filtra e ordena o que veio.
 */
export function ListaCartao({ cartao }: { cartao: CartaoLista }) {
  const { colunas, rotuloTotal } = cartao;
  const { escolhido, escolher } = useSegmento(cartao.segmento?.cartao);
  const [busca, setBusca] = useState('');
  const [filtros, setFiltros] = useState<Record<string, string>>({});
  // a ordem de início vem da API (o sentido em "asc"/"desc"); depois, a do cabeçalho
  const [ordem, setOrdem] = useState<OrdemTabela | null>(() =>
    cartao.ordenacao
      ? { coluna: cartao.ordenacao.coluna, crescente: cartao.ordenacao.direcao === 'asc' }
      : null,
  );
  const [aberta, setAberta] = useState<string | null>(null);
  const [todas, setTodas] = useState(false);
  // o botão de seção escolhido (null: "Todas")
  const [secao, setSecao] = useState<string | null>(null);

  const q = semAcento(busca.trim());
  const filtrando = q !== '' || Object.values(filtros).some(Boolean) || secao != null;
  // o texto de busca de cada linha, sem acento, preparado uma vez (e não a cada tecla)
  const textos = useMemo(
    () => new Map(cartao.linhas.map((l) => [l, semAcento(l.busca ?? '')])),
    [cartao.linhas],
  );
  const passam = cartao.linhas.filter(
    (l) =>
      (!escolhido || !cartao.segmento || l.chaves?.[cartao.segmento.chave] === escolhido.id) &&
      (!secao || !cartao.secoes || l.chaves?.[cartao.secoes.chave] === secao) &&
      Object.entries(filtros).every(([k, v]) => !v || l.chaves?.[k] === v) &&
      (!q || (textos.get(l) ?? '').includes(q)),
  );
  const ordenadas = ordem ? ordenarPor(passam, (l) => l.celulas[ordem.coluna], ordem.crescente) : passam;
  const limite = cartao.limite ?? null;
  const corta = limite != null && !todas && ordenadas.length > limite;
  const visiveis = corta ? ordenadas.slice(0, limite) : ordenadas;

  // sem busca nem filtro da lista, o total vem da API (do segmento escolhido ou da lista toda)
  const total = filtrando
    ? null
    : escolhido && cartao.segmento
      ? (cartao.segmento.totais[escolhido.id] ?? null)
      : (cartao.total ?? null);
  const contagem =
    total != null && total > passam.length
      ? `Mostrando ${contar(passam.length)} de ${contar(total)} ${rotuloTotal}`
      : `${contar(passam.length)} ${rotuloTotal}`;

  // o primeiro clique: texto em ordem alfabética; número do maior para o menor (ordenarTabela.ts)
  const clicarColuna = (j: number) =>
    setOrdem((atual) =>
      proximaOrdem(
        atual,
        j,
        cartao.linhas.map((l) => l.celulas[j]),
      ),
    );

  const alternar = (id: string) => setAberta((atual) => (atual === id ? null : id));
  const resumo = (secao && cartao.secoes?.opcoes.find((o) => o.id === secao)?.resumo) || cartao.resumo;

  return (
    <CaixaCartao cartao={cartao}>
      {resumo && (
        <div className="lst-resumo">
          <b>{formatarValor(resumo.valor)}</b>
          <span>
            <Trechos trechos={resumo.texto} />
          </span>
        </div>
      )}
      {cartao.alerta && (
        <div className={`callout lst-alerta ${STATUS[cartao.alerta.status].classe}`}>
          <Trechos trechos={cartao.alerta.texto} />
        </div>
      )}
      {cartao.secoes && (
        <div className="lst-secoes" role="group" aria-label="Seção">
          {[
            { id: null, rotulo: cartao.secoes.rotuloTodas, resumo: cartao.resumo },
            ...cartao.secoes.opcoes,
          ].map((o) => (
            <button
              key={o.id ?? ''}
              type="button"
              className="lst-secao"
              aria-pressed={secao === o.id}
              onClick={() => {
                setSecao(o.id);
                setAberta(null);
              }}
            >
              <span>{o.rotulo}</span>
              {o.resumo && <em>{formatarValor(o.resumo.valor)}</em>}
            </button>
          ))}
        </div>
      )}
      <BarraTabela
        busca={cartao.busca ? { rotulo: cartao.busca.rotulo, valor: busca, onMudar: setBusca } : null}
        listas={(cartao.filtros ?? []).map((f) => ({
          chave: f.id,
          rotulo: f.rotulo,
          todos: f.todos,
          opcoes: f.opcoes.map((o) => ({ valor: o.id, rotulo: o.rotulo })),
          valor: filtros[f.id] ?? '',
          onMudar: (valor) => setFiltros((atual) => ({ ...atual, [f.id]: valor })),
        }))}
      >
        <div className="lst-situacao">
          {escolhido && (
            <button
              type="button"
              className={`lst-chip seg-${escolhido.estilo}`}
              aria-label={`Tirar o filtro do segmento ${escolhido.nome}`}
              onClick={() => escolher(null)}
            >
              <i className="seg-amostra" aria-hidden="true" />
              {escolhido.nome}
              <span className="lst-chip-x" aria-hidden="true">
                ×
              </span>
            </button>
          )}
          <span className="lst-conta" role="status">
            {contagem}
          </span>
        </div>
      </BarraTabela>
      <div className="scroll-x">
        <table className="tbl tbl-compacta lst-tbl">
          <CabecalhoOrdenavel
            colunas={colunas}
            ordem={ordem}
            ordena={(j) => colunas[j]?.ordenavel === true}
            onOrdenar={clicarColuna}
          />
          <tbody>
            {visiveis.length === 0 ? (
              <tr>
                <td colSpan={colunas.length} className="l muted">
                  {cartao.vazio ?? 'Nada para mostrar com esses filtros.'}
                </td>
              </tr>
            ) : (
              visiveis.map((l) => (
                <Linha
                  key={l.id}
                  linha={l}
                  colunas={colunas}
                  aberta={aberta === l.id}
                  onAlternar={() => alternar(l.id)}
                />
              ))
            )}
          </tbody>
        </table>
      </div>
      {corta && (
        <div className="lst-mais">
          <button type="button" className="link" onClick={() => setTodas(true)}>
            Mostrar mais {contar(ordenadas.length - visiveis.length)} {rotuloTotal}
          </button>
        </div>
      )}
    </CaixaCartao>
  );
}

interface PropsLinha {
  linha: LinhaLista;
  colunas: ColunaLista[];
  aberta: boolean;
  onAlternar: () => void;
}

function Linha({ linha, colunas, aberta, onAlternar }: PropsLinha) {
  const celula = (j: number) => {
    const c = linha.celulas[j];
    if (!c) return <td key={j} className={classeColuna(colunas[j], j)} />;
    return (
      <td key={j} className={[classeColuna(colunas[j], j), classeCelula(c)].filter(Boolean).join(' ')}>
        <ConteudoCelula celula={c} />
      </td>
    );
  };
  if (!linha.abre) return <tr>{colunas.map((_, j) => celula(j))}</tr>;

  const [primeira] = linha.celulas;
  // clicar em qualquer parte da linha abre (menos num botão ou atalho dentro dela)
  const clicar = (e: MouseEvent<HTMLTableRowElement>) => {
    if (!(e.target as HTMLElement).closest('button, a')) onAlternar();
  };
  return (
    <>
      <tr className={`lst-abre${aberta ? ' aberta' : ''}`} onClick={clicar}>
        <th
          scope="row"
          className={[classeColuna(colunas[0], 0), primeira && classeCelula(primeira)]
            .filter(Boolean)
            .join(' ')}
        >
          <button type="button" className="lst-abre-btn" aria-expanded={aberta} onClick={onAlternar}>
            <span className="lst-chev" aria-hidden="true" />
            <span>{primeira && <ConteudoCelula celula={primeira} />}</span>
          </button>
        </th>
        {colunas.slice(1).map((_, j) => celula(j + 1))}
      </tr>
      {aberta && (
        <tr className="lst-det-linha">
          <td colSpan={colunas.length} className="l">
            <Abertura abre={linha.abre} />
          </td>
        </tr>
      )}
    </>
  );
}

function Abertura({ abre }: { abre: AberturaLista }) {
  if (abre.colunas && abre.linhas)
    return <SubLista abre={abre} colunas={abre.colunas} linhas={abre.linhas} />;
  const links = (abre.links ?? []).map((k) => <LinkParaTela key={k.tela} link={k} />);
  const blocos = (abre.blocos ?? []).map((b) => <Bloco key={b.titulo} bloco={b} />);
  if (!abre.grafico)
    return (
      <div className="lst-blocos">
        {blocos}
        {links.length > 0 && <p className="lst-links">{links}</p>}
      </div>
    );
  return (
    <div className="lst-det">
      <div>
        <h3>{abre.titulo}</h3>
        {abre.subtitulo && <p className="r-sub">{abre.subtitulo}</p>}
        {abre.legenda && abre.legenda.length > 0 && (
          <Legenda className="legend-grafico lst-det-leg" itens={abre.legenda} />
        )}
        {/* o preço e o custo têm a faixa da margem embaixo: pedem mais altura */}
        <Grafico
          grafico={abre.grafico}
          aria={abre.titulo ?? ''}
          altura={abre.grafico.tipo === 'preco-custo' ? 270 : 180}
        />
      </div>
      <div className="lst-det-lado">
        {(abre.numeros ?? []).map((n) => (
          <div key={n.rotulo} className="lst-det-num">
            <span className="lst-det-r">{n.rotulo}</span>
            <b className={n.status ? `t-${STATUS[n.status].classe}` : undefined}>
              {formatarExibicao(n.valor, { comSinal: n.comSinal })}
            </b>
            {n.contexto && <span className="r-sub">{n.contexto}</span>}
          </div>
        ))}
        {blocos}
        {abre.acao && abre.acao.length > 0 && (
          <p className="lst-det-acao">
            <Trechos trechos={abre.acao} />
          </p>
        )}
        {links.length > 0 && <p className="lst-links">{links}</p>}
      </div>
    </div>
  );
}

function Bloco({ bloco: b }: { bloco: BlocoAbertura }) {
  const tom = (t: BlocoAbertura['linhas'][number]['tom']) => (t ? `t-${STATUS[t].classe}` : undefined);
  // a coluna dos operadores só existe quando o bloco é uma conta
  const comOperador = b.linhas.some((l) => l.operador);
  return (
    <div className="lst-bloco">
      <h3>{b.titulo}</h3>
      <dl>
        {b.linhas.map((l) => (
          <div key={l.rotulo} className={l.forte ? 'forte' : undefined}>
            <dt>
              {comOperador && (
                <span className="lst-op" aria-hidden="true">
                  {l.operador ?? ''}
                </span>
              )}
              {l.rotulo}
            </dt>
            <dd className={l.sub ? undefined : tom(l.tom)}>
              {formatarExibicao(l.valor)}
              {l.sub && (
                <span className={['r-sub', 'cel-sub', tom(l.tom)].filter(Boolean).join(' ')}>{l.sub}</span>
              )}
            </dd>
          </div>
        ))}
      </dl>
      {b.nota && <p className="note">{b.nota}</p>}
      {b.alerta && (
        <p className="lst-bloco-alerta">
          <IconeStatus status="atencao" />
          {b.alerta}
        </p>
      )}
    </div>
  );
}

interface PropsSubLista {
  abre: AberturaLista;
  colunas: ColunaLista[];
  linhas: LinhaLista[];
}

/**
 * A sublista que abre embaixo da linha (as viagens da rota, os pedidos da viagem): na ordem da API, com
 * uma linha aberta por vez, que pode abrir a próxima sublista.
 */
function SubLista({ abre, colunas, linhas }: PropsSubLista) {
  const [aberta, setAberta] = useState<string | null>(null);
  return (
    <div className="lst-sublista">
      {abre.titulo && (
        <div className="lst-sub-h">
          <h3>{abre.titulo}</h3>
          {abre.subtitulo && <p className="r-sub">{abre.subtitulo}</p>}
        </div>
      )}
      <table className="tbl tbl-compacta lst-tbl lst-sub">
        <thead>
          <tr>
            {colunas.map((c, j) => (
              <th key={j} className={classeColuna(c, j)} scope="col">
                {c.rotulo}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {linhas.map((l) => (
            <Linha
              key={l.id}
              linha={l}
              colunas={colunas}
              aberta={aberta === l.id}
              onAlternar={() => setAberta((atual) => (atual === l.id ? null : l.id))}
            />
          ))}
        </tbody>
      </table>
      {abre.rodape && <p className="note">{abre.rodape}</p>}
    </div>
  );
}
