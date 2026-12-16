import { Legenda } from '../../components/Legenda';
import { useEffect, useMemo, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { chaveDosFiltros, textoDaRecusa } from '../../api/client';
import { useLinhasLista } from '../../api/useLinhasLista';
import { IconeStatus } from '../../components/Pill';
import { Trechos } from '../../components/Trechos';
import { Grafico } from '../../charts/Grafico';
import type {
  AberturaLista,
  BlocoAbertura,
  CartaoLista,
  ColunaLista,
  LinhaLista,
  PedidoPaginaLista,
} from '../../contracts/painel';
import { formatarExibicao, formatarValor, semAcento } from '../../format';
import { STATUS } from '../../theme/status';
import { CaixaCartao } from './CaixaCartao';
import { ConteudoCelula } from './Celula';
import { classeCelula, classeColuna } from './classeCelula';
import { useConsultaPainel, useSegmento, type SegmentoEscolhido } from './consultaPainel';
import { LinkParaTela } from './LinkParaTela';
import { ordenarPor, proximaOrdem, type OrdemTabela } from './ordenarTabela';
import { BarraTabela, CabecalhoOrdenavel, type ListaSuspensa } from './partesTabela';
import './Lista.css';
import { textoMais, textoMenos } from './usePrimeiros';
import './Segmentos.css';

const contar = (n: number) => formatarValor({ valor: n, unidade: 'qtd' });

/** A espera depois da última tecla antes de pedir a busca à API (lista paginada). */
export const ESPERA_BUSCA_MS = 300;

/** A ordem de início da lista, que vem da API (o sentido em "asc"/"desc"). */
const ordemInicial = (cartao: CartaoLista): OrdemTabela | null =>
  cartao.ordenacao
    ? { coluna: cartao.ordenacao.coluna, crescente: cartao.ordenacao.direcao === 'asc' }
    : null;

/**
 * Lista com busca, filtros, ordenação pelo cabeçalho e a linha que abre na própria tabela, uma por vez
 * (Carteira de clientes). Ligada a uma Matriz RFV (`segmento`), mostra só o segmento escolhido nela.
 * Sem `paginada`, o front filtra e ordena o que veio, com "Mostrar mais"; com ela, a API faz isso sobre
 * a lista inteira e manda uma página por vez.
 */
export function ListaCartao({ cartao }: { cartao: CartaoLista }) {
  return cartao.paginada ? (
    <ListaPaginada cartao={cartao} porPagina={cartao.paginada.porPagina} />
  ) : (
    <ListaNoFront cartao={cartao} />
  );
}

/** O front só filtra, procura e ordena as linhas que vieram. */
function ListaNoFront({ cartao }: { cartao: CartaoLista }) {
  const { rotuloTotal } = cartao;
  const { escolhido, escolher } = useSegmento(cartao.segmento?.cartao);
  const [busca, setBusca] = useState('');
  const [filtros, setFiltros] = useState<Record<string, string>>({});
  // a ordem de início vem da API; depois, a do cabeçalho
  const [ordem, setOrdem] = useState<OrdemTabela | null>(() => ordemInicial(cartao));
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
  const corta = limite != null && ordenadas.length > limite;
  const visiveis = corta && !todas ? ordenadas.slice(0, limite) : ordenadas;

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

  const resumo = (secao && cartao.secoes?.opcoes.find((o) => o.id === secao)?.resumo) || cartao.resumo;

  return (
    <CaixaCartao cartao={cartao}>
      <TopoLista cartao={cartao} resumo={resumo} />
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
        listas={listasDeFiltro(cartao, filtros, (id, valor) =>
          setFiltros((atual) => ({ ...atual, [id]: valor })),
        )}
      >
        <div className="lst-situacao">
          {escolhido && <ChipSegmento segmento={escolhido} onTirar={() => escolher(null)} />}
          <span className="lst-conta" role="status">
            {contagem}
          </span>
        </div>
      </BarraTabela>
      <TabelaLista
        cartao={cartao}
        linhas={visiveis}
        ordem={ordem}
        onOrdenar={clicarColuna}
        aberta={aberta}
        onAlternar={(id) => setAberta((atual) => (atual === id ? null : id))}
      />
      {corta && (
        <div className="lst-mais">
          <button type="button" className="link" onClick={() => setTodas((t) => !t)}>
            {todas ? textoMenos(limite) : textoMais(ordenadas.length)}
          </button>
        </div>
      )}
    </CaixaCartao>
  );
}

/** O valor depois de `ms` sem mudar (a busca só vai para a API quando a pessoa para de digitar). */
function useValorAtrasado<T>(valor: T, ms: number): T {
  const [atrasado, setAtrasado] = useState(valor);
  useEffect(() => {
    const t = setTimeout(() => setAtrasado(valor), ms);
    return () => clearTimeout(t);
  }, [valor, ms]);
  return atrasado;
}

/**
 * A API procura, filtra e ordena a lista inteira e manda uma página por vez. A primeira página sem
 * busca, filtro nem outra ordem é a que veio com a tela; as outras são pedidas à parte. O segmento da
 * matriz é o filtro `segmento` da barra: escolher num escolhe no outro.
 */
function ListaPaginada({ cartao, porPagina }: { cartao: CartaoLista; porPagina: number }) {
  const { rotuloTotal } = cartao;
  const consulta = useConsultaPainel();
  const { escolhido, escolher } = useSegmento(cartao.segmento?.cartao);
  const chaveSegmento = cartao.segmento?.chave;
  const segmentoNaBarra = chaveSegmento != null && (cartao.filtros ?? []).some((f) => f.id === chaveSegmento);
  const [busca, setBusca] = useState('');
  const buscaPedida = useValorAtrasado(busca.trim(), ESPERA_BUSCA_MS);
  // os filtros da barra, menos o segmento (que fica na escolha da matriz)
  const [filtros, setFiltros] = useState<Record<string, string>>({});
  const inicial = useMemo(() => ordemInicial(cartao), [cartao]);
  const [ordem, setOrdem] = useState<OrdemTabela | null>(inicial);
  const [pagina, setPagina] = useState(1);
  const [aberta, setAberta] = useState<string | null>(null);
  const topo = useRef<HTMLDivElement>(null);

  const escolhas: Record<string, string> = Object.fromEntries(
    Object.entries({
      ...filtros,
      ...(chaveSegmento && escolhido ? { [chaveSegmento]: escolhido.id } : {}),
    }).filter(([, v]) => v),
  );
  // busca, filtro ou ordem nova: volta para a página 1 (ajuste durante a renderização, sem efeito)
  const criterio = JSON.stringify([buscaPedida, chaveDosFiltros(escolhas), ordem]);
  const [criterioAnterior, setCriterioAnterior] = useState(criterio);
  if (criterio !== criterioAnterior) {
    setCriterioAnterior(criterio);
    setPagina(1);
    setAberta(null);
  }

  const mesmaOrdem = ordem?.coluna === inicial?.coluna && ordem?.crescente === inicial?.crescente;
  const daTela = pagina === 1 && !buscaPedida && Object.keys(escolhas).length === 0 && mesmaOrdem;
  const pedido: PedidoPaginaLista = {
    pagina,
    busca: buscaPedida || undefined,
    ordem: ordem?.coluna,
    direcao: ordem ? (ordem.crescente ? 'asc' : 'desc') : undefined,
    filtros: escolhas,
  };
  // 422 "Filtro inválido.": a opção sumiu (um vendedor saiu da carteira); limpa os filtros e volta à página 1
  const resposta = useLinhasLista(consulta, cartao.id, pedido, !daTela, () => {
    setFiltros({});
    escolher(null);
  });
  const veio = resposta.data;

  // página além do fim (a carteira mudou entre a tela e a página): volta para a última
  if (!daTela && veio && !resposta.isPlaceholderData && veio.linhas.length === 0 && veio.total > 0) {
    const ultima = Math.max(1, Math.ceil(veio.total / veio.porPagina));
    if (ultima < pagina) setPagina(ultima);
  }

  const atual = daTela
    ? { linhas: cartao.linhas, total: cartao.total ?? cartao.linhas.length }
    : veio && !(resposta.isError && !resposta.isPlaceholderData)
      ? veio
      : null;
  const linhas = atual?.linhas ?? [];
  const ultimaPagina = atual ? Math.max(1, Math.ceil(atual.total / porPagina)) : pagina;
  const primeira = (pagina - 1) * porPagina + 1;
  const contagem = !atual
    ? resposta.isError
      ? ''
      : 'Carregando…'
    : linhas.length === 0
      ? `${contar(atual.total)} ${rotuloTotal}`
      : `${contar(primeira)}–${contar(primeira + linhas.length - 1)} de ${contar(atual.total)} ${rotuloTotal}`;

  const irPara = (n: number) => {
    setPagina(n);
    setAberta(null);
    topo.current?.scrollIntoView?.({ block: 'nearest' });
  };
  const clicarColuna = (j: number) =>
    setOrdem((o) =>
      proximaOrdem(
        o,
        j,
        linhas.map((l) => l.celulas[j]),
      ),
    );

  let semLinhas: ReactNode = undefined;
  if (!atual && resposta.isError)
    semLinhas = (
      <>
        {textoDaRecusa(resposta.error, 'Não deu para carregar a lista.')}{' '}
        <button type="button" className="link" onClick={() => void resposta.refetch()}>
          Tentar de novo
        </button>
      </>
    );
  else if (!atual) semLinhas = 'Carregando…';

  return (
    <CaixaCartao cartao={cartao}>
      <TopoLista cartao={cartao} resumo={cartao.resumo} />
      <div ref={topo}>
        <BarraTabela
          busca={cartao.busca ? { rotulo: cartao.busca.rotulo, valor: busca, onMudar: setBusca } : null}
          listas={listasDeFiltro(
            cartao,
            { ...filtros, ...(segmentoNaBarra ? { [chaveSegmento]: escolhido?.id ?? '' } : {}) },
            (id, valor) =>
              id === chaveSegmento && segmentoNaBarra
                ? escolher(valor || null)
                : setFiltros((a) => ({ ...a, [id]: valor })),
          )}
        >
          <div className="lst-situacao">
            {escolhido && !segmentoNaBarra && (
              <ChipSegmento segmento={escolhido} onTirar={() => escolher(null)} />
            )}
            <span className="lst-conta" role="status">
              {contagem}
            </span>
          </div>
        </BarraTabela>
      </div>
      <TabelaLista
        cartao={cartao}
        linhas={linhas}
        ordem={ordem}
        onOrdenar={clicarColuna}
        aberta={aberta}
        onAlternar={(id) => setAberta((a) => (a === id ? null : id))}
        semLinhas={semLinhas}
        carregando={!daTela && resposta.isFetching}
      />
      {atual && ultimaPagina > 1 && (
        <nav className="lst-paginas" aria-label={`Páginas de ${cartao.titulo}`}>
          <button type="button" className="link" disabled={pagina <= 1} onClick={() => irPara(pagina - 1)}>
            ‹ Anterior
          </button>
          <span>
            Página {contar(pagina)} de {contar(ultimaPagina)}
          </span>
          <button
            type="button"
            className="link"
            disabled={pagina >= ultimaPagina}
            onClick={() => irPara(pagina + 1)}
          >
            Próxima ›
          </button>
        </nav>
      )}
    </CaixaCartao>
  );
}

/** As listas suspensas de `filtros` da lista, com o valor escolhido de cada uma. */
function listasDeFiltro(
  cartao: CartaoLista,
  valores: Record<string, string>,
  onMudar: (id: string, valor: string) => void,
): ListaSuspensa[] {
  return (cartao.filtros ?? []).map((f) => ({
    chave: f.id,
    rotulo: f.rotulo,
    todos: f.todos,
    opcoes: f.opcoes.map((o) => ({ valor: o.id, rotulo: o.rotulo })),
    valor: valores[f.id] ?? '',
    onMudar: (valor) => onMudar(f.id, valor),
  }));
}

/** O total em cima da lista e o aviso logo abaixo dele. */
function TopoLista({ cartao, resumo }: { cartao: CartaoLista; resumo: CartaoLista['resumo'] }) {
  return (
    <>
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
    </>
  );
}

/** O chip do segmento escolhido na matriz, que tira o filtro. */
function ChipSegmento({ segmento, onTirar }: { segmento: SegmentoEscolhido; onTirar: () => void }) {
  return (
    <button
      type="button"
      className={`lst-chip seg-${segmento.estilo}`}
      aria-label={`Tirar o filtro do segmento ${segmento.nome}`}
      onClick={onTirar}
    >
      <i className="seg-amostra" aria-hidden="true" />
      {segmento.nome}
      <span className="lst-chip-x" aria-hidden="true">
        ×
      </span>
    </button>
  );
}

interface PropsTabela {
  cartao: CartaoLista;
  linhas: LinhaLista[];
  ordem: OrdemTabela | null;
  onOrdenar: (coluna: number) => void;
  aberta: string | null;
  onAlternar: (id: string) => void;
  /** no lugar das linhas (carregando, a falha); sem ele e sem linhas, o `vazio` da API */
  semLinhas?: ReactNode;
  /** a página nova a caminho: as linhas de antes ficam, apagadas */
  carregando?: boolean;
}

function TabelaLista({
  cartao,
  linhas,
  ordem,
  onOrdenar,
  aberta,
  onAlternar,
  semLinhas,
  carregando,
}: PropsTabela) {
  const { colunas } = cartao;
  return (
    <div className="scroll-x">
      <table
        className={`tbl tbl-compacta lst-tbl${carregando ? ' lst-carregando' : ''}`}
        aria-busy={carregando || undefined}
      >
        <CabecalhoOrdenavel
          colunas={colunas}
          ordem={ordem}
          ordena={(j) => colunas[j]?.ordenavel === true}
          onOrdenar={onOrdenar}
        />
        <tbody>
          {semLinhas != null || linhas.length === 0 ? (
            <tr>
              <td colSpan={colunas.length} className="l muted">
                {semLinhas ?? cartao.vazio ?? 'Nada para mostrar com esses filtros.'}
              </td>
            </tr>
          ) : (
            linhas.map((l) => (
              <Linha
                key={l.id}
                linha={l}
                colunas={colunas}
                aberta={aberta === l.id}
                onAlternar={() => onAlternar(l.id)}
              />
            ))
          )}
        </tbody>
      </table>
    </div>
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
