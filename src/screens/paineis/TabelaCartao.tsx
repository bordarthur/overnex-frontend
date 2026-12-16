import { useMemo, useState } from 'react';
import { ApiErro, type FiltrosPainel } from '../../api/client';
import { useNomes } from '../../api/useNomes';
import { Chave } from '../../components/Chave';
import { Trechos } from '../../components/Trechos';
import type { CartaoTabela, TelaPainel } from '../../contracts/painel';
import { semAcento } from '../../format';
import { STATUS } from '../../theme/status';
import { CaixaCartao } from './CaixaCartao';
import { ConteudoCelula } from './Celula';
import { classeCelula, classeColuna } from './classeCelula';
import { useConsultaPainel } from './consultaPainel';
import { LinkParaTela } from './LinkParaTela';
import { BarraTabela, CabecalhoOrdenavel } from './partesTabela';
import {
  colunaOrdena,
  opcoesDaColuna,
  ordenarPor,
  proximaOrdem,
  textoDaCelula,
  textoDaLinha,
  type OrdemTabela,
} from './ordenarTabela';
import './TabelaCartao.css';
import { textoMais, textoMenos } from './usePrimeiros';

type Tabela = Pick<CartaoTabela, 'colunas' | 'linhas' | 'variante' | 'ordenar' | 'busca' | 'filtros'>;

/**
 * Tabela comprida (mais linhas que isto) num cartão que divide a linha com outro: rola por dentro,
 * com o cabeçalho fixo, para o cartão não ficar bem mais alto que o vizinho ("Quem cobrar hoje", com
 * até 20 clientes). No cartão de largura inteira, a tabela aparece toda.
 */
const LINHAS_SEM_ROLAR = 12;

/**
 * Tabela com farol por célula e por linha (relatórios, atingimento mês a mês, linhas de produto). O
 * cabeçalho ordena as colunas que têm o que ordenar, e a tabela comprida ganha a busca; os filtros de
 * lista suspensa vêm da API. Com `ordenar: false` (e nas variantes tendencia e listrada), fica a
 * ordem da API.
 */
export function TabelaCartao({ cartao }: { cartao: CartaoTabela }) {
  const consulta = useConsultaPainel();
  // "Mostrar nomes" só quando a API manda a chave (perfil que pode ver dado nominal) e há consulta
  if (cartao.nomes && consulta)
    return <TabelaComNomes cartao={cartao} rotulo={cartao.nomes.rotulo} {...consulta} />;
  return (
    <CaixaCartao cartao={cartao} controle={cartao.link && <LinkParaTela link={cartao.link} />}>
      <Grade
        tabela={cartao}
        cartao={cartao}
        aviso={cartao.vazio ?? 'Nada para mostrar com esses filtros.'}
        limite={cartao.limite ?? undefined}
      />
      {cartao.rodape && cartao.rodape.length > 0 && (
        <p className="tbl-rodape">
          <Trechos trechos={cartao.rodape} />
        </p>
      )}
    </CaixaCartao>
  );
}

interface PropsComNomes {
  cartao: CartaoTabela;
  rotulo: string;
  tela: TelaPainel;
  filtros: FiltrosPainel;
}

/** Com a chave ligada, a tabela agregada dá lugar à de uma linha por pessoa, pedida à parte. */
function TabelaComNomes({ cartao, rotulo, tela, filtros }: PropsComNomes) {
  const [ligada, setLigada] = useState(false);
  const { consulta, esquecer } = useNomes(tela, cartao.id, filtros, ligada);
  const mudar = (agora: boolean) => {
    setLigada(agora);
    if (!agora) esquecer();
  };
  const chave = <Chave rotulo={rotulo} ligada={ligada} onMudar={mudar} />;

  if (!ligada || !consulta.isSuccess) {
    const aviso = !ligada
      ? (cartao.vazio ?? 'Nada para mostrar com esses filtros.')
      : consulta.isError
        ? consulta.error instanceof ApiErro
          ? consulta.error.message
          : 'Não conseguimos carregar os nomes agora.'
        : 'Carregando os nomes…';
    return (
      <CaixaCartao cartao={cartao} controle={chave}>
        <Grade
          tabela={cartao}
          cartao={cartao}
          aviso={aviso}
          soAviso={ligada}
          limite={cartao.limite ?? undefined}
        />
      </CaixaCartao>
    );
  }
  const nomes = consulta.data;
  return (
    <CaixaCartao cartao={{ ...cartao, subtitulo: nomes.subtitulo ?? cartao.subtitulo }} controle={chave}>
      <Grade
        tabela={{ ...nomes, variante: cartao.variante, ordenar: cartao.ordenar }}
        cartao={cartao}
        aviso={nomes.vazio ?? 'Nada para mostrar com esses filtros.'}
        // uma linha por pessoa: o mesmo corte da tabela por cargo
        limite={cartao.limite ?? undefined}
      />
    </CaixaCartao>
  );
}

interface PropsGrade {
  tabela: Tabela;
  // o cartão da tabela: a largura decide se ela rola, e o título dá nome à área de rolagem
  cartao: Pick<CartaoTabela, 'largura' | 'titulo'>;
  // texto da linha única quando não há linhas (ou, com soAviso, no lugar delas)
  aviso: string;
  soAviso?: boolean;
  // mostra só as primeiras linhas, com o botão para ver todas
  limite?: number;
  // cada célula leva o rótulo da coluna em `data-label` (a tabela que vira cartões no celular)
  rotulos?: boolean;
}

type Linha = Tabela['linhas'][number];

/** As células de uma coluna, linha a linha. */
const celulasDa = (linhas: Linha[], j: number) => linhas.map((l) => l.celulas[j]);

/** Acima disto, a tabela ganha a busca mesmo sem a API pedir. */
const LINHAS_SEM_BUSCA = 8;

/** A tabela com a busca, os filtros e a ordem pelo cabeçalho (também usada pela Equipe comercial). */
export function Grade({ tabela, cartao, aviso, soAviso = false, limite, rotulos = false }: PropsGrade) {
  const { colunas, variante = 'padrao' } = tabela;
  // a ordem escolhida no cabeçalho; sem ela, a ordem da API
  const [ordem, setOrdem] = useState<OrdemTabela | null>(null);
  const [todas, setTodas] = useState(false);
  const [busca, setBusca] = useState('');
  // o texto escolhido em cada filtro, pela coluna ('' ou ausente: todos)
  const [filtros, setFiltros] = useState<Record<number, string>>({});

  // a ordem da API é o sentido da tabela (as safras, os indicadores, a semana a semana)
  const ordena = tabela.ordenar !== false && variante !== 'tendencia' && variante !== 'listrada';
  // tabela em que a cor da célula é o próprio dado, como a safra (manual 5.18): o fundo vira pílula clara
  const matriz = variante === 'calor' || variante === 'tendencia' || variante === 'listrada';
  // O que só depende das linhas fica guardado entre os renders: a cada tecla da busca só se filtra e
  // ordena, sem formatar de novo todas as células.
  const { linhas, filtros: filtrosDaApi } = tabela;
  const { ordenaColuna, listas, textos } = useMemo(() => {
    return {
      ordenaColuna: colunas.map(
        (c, j) => ordena && c.ordenavel !== false && colunaOrdena(celulasDa(linhas, j)),
      ),
      listas: (filtrosDaApi ?? [])
        .filter((f) => f.coluna < colunas.length)
        .map((f) => ({ ...f, opcoes: opcoesDaColuna(celulasDa(linhas, f.coluna)) })),
      textos: linhas.map((l) => textoDaLinha(l.celulas)),
    };
  }, [linhas, colunas, filtrosDaApi, ordena]);
  const rotuloBusca =
    tabela.busca?.rotulo ?? (ordena && tabela.linhas.length > LINHAS_SEM_BUSCA ? 'Procurar na tabela' : null);
  const temBarra = !soAviso && tabela.linhas.length > 0 && (rotuloBusca != null || listas.length > 0);

  const q = semAcento(busca.trim());
  const escolhidos = Object.entries(filtros).filter(([, v]) => v);
  const filtrando = q !== '' || escolhidos.length > 0;
  const passam = tabela.linhas
    .map((linha, i) => ({ linha, i }))
    .filter(
      ({ linha, i }) =>
        escolhidos.every(([j, v]) => textoDaCelula(linha.celulas[Number(j)]) === v) &&
        (!q || textos[i]?.includes(q)),
    );
  const ordenadas = ordem
    ? ordenarPor(passam, (v) => v.linha.celulas[ordem.coluna], ordem.crescente)
    : passam;
  const corta = limite != null && !soAviso && ordenadas.length > limite;
  const visiveis = corta && !todas ? ordenadas.slice(0, limite) : ordenadas;
  const rola = !soAviso && cartao.largura < 12 && visiveis.length > LINHAS_SEM_ROLAR;
  const avisoVazio = filtrando && tabela.linhas.length > 0 ? 'Nada encontrado com essa busca.' : aviso;

  const classeDa = (i: number) => classeColuna(colunas[i], i);
  const classeLinha = (linha: Linha) =>
    [linha.status ? `rowcf-${STATUS[linha.status].classe}` : '', linha.separar ? 'sep' : '']
      .filter(Boolean)
      .join(' ') || undefined;
  return (
    <>
      {temBarra && (
        <BarraTabela
          busca={rotuloBusca != null ? { rotulo: rotuloBusca, valor: busca, onMudar: setBusca } : null}
          listas={listas.map((f) => ({
            chave: String(f.coluna),
            rotulo: f.rotulo,
            todos: f.todos,
            opcoes: f.opcoes.map((o) => ({ valor: o, rotulo: o })),
            valor: filtros[f.coluna] ?? '',
            onMudar: (valor) => setFiltros((atual) => ({ ...atual, [f.coluna]: valor })),
          }))}
        >
          {filtrando && (
            <span className="tbl-conta" role="status">
              {passam.length} de {tabela.linhas.length}
            </span>
          )}
        </BarraTabela>
      )}
      <div
        className={`scroll-x${rola ? ' tbl-rola' : ''}`}
        // área de rolagem alcançável pelo teclado
        {...(rola && { tabIndex: 0, role: 'group', 'aria-label': `${cartao.titulo}: todas as linhas` })}
      >
        <table className={`tbl tbl-${variante}`}>
          <CabecalhoOrdenavel
            colunas={colunas}
            ordem={ordem}
            ordena={(i) => ordenaColuna[i] ?? false}
            onOrdenar={(i) => setOrdem((atual) => proximaOrdem(atual, i, celulasDa(linhas, i)))}
          />
          <tbody>
            {soAviso || visiveis.length === 0 ? (
              <tr>
                <td colSpan={colunas.length} className="l muted" role={soAviso ? 'status' : undefined}>
                  {avisoVazio}
                </td>
              </tr>
            ) : (
              visiveis.map(({ linha, i }) => (
                <tr key={i} className={classeLinha(linha)}>
                  {linha.celulas.map((c, j) => (
                    <td
                      key={j}
                      className={[classeDa(j), classeCelula(c, matriz)].filter(Boolean).join(' ')}
                      data-label={rotulos ? colunas[j]?.rotulo : undefined}
                    >
                      <ConteudoCelula celula={c} curto={variante === 'tendencia'} matriz={matriz} />
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {corta && (
        <button type="button" className="link tbl-mais" onClick={() => setTodas((t) => !t)}>
          {todas ? textoMenos(limite) : textoMais(ordenadas.length)}
        </button>
      )}
    </>
  );
}
