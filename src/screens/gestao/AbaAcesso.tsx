import { Fragment, useState } from 'react';
import { useGestao, useGravarGestao } from '../../api/useGestao';
import { Chave } from '../../components/Chave';
import type {
  ClienteGestaoPayload,
  LinhaDaMatriz,
  MatrizDeAcesso,
  UsuarioDoCliente,
} from '../../contracts/gestao';
import { erroDaGravacao } from './apoio';
import { ConvidarUsuario } from './ConvidarUsuario';
import { GavetaUsuario } from './GavetaUsuario';
import { BotaoConvite, CelulaPessoa, CelulaSituacao, Empresas, SessaoDaPessoa } from './partesUsuarios';

interface Props {
  cliente: ClienteGestaoPayload['cliente'];
  usuarios: UsuarioDoCliente[];
  acesso: MatrizDeAcesso;
}

/** Aba "Usuários e acesso": quem acessa a empresa e o que cada perfil enxerga nela. */
export function AbaAcesso({ cliente, usuarios, acesso }: Props) {
  return (
    <>
      <QuemAcessa cliente={cliente} usuarios={usuarios} />
      <Matriz slug={cliente.slug} acesso={acesso} />
    </>
  );
}

function QuemAcessa({ cliente, usuarios }: Pick<Props, 'cliente' | 'usuarios'>) {
  const gestao = useGestao();
  const [editando, setEditando] = useState<string | null>(null);
  const emEdicao = usuarios.find((u) => u.id === editando);
  const sessoes = gestao.data?.sessoes ?? [];

  return (
    <section className="gst-cartao" aria-labelledby="gst-quem-titulo">
      <div className="gst-cartao-topo">
        <div>
          <h2 id="gst-quem-titulo">Quem acessa {cliente.nome}</h2>
          <p className="sub">
            Pessoas ligadas a esta empresa. Admin BORD vê todas as empresas e não aparece aqui.
          </p>
        </div>
        <ConvidarUsuario empresa={cliente.slug} rotulo={`Convidar para ${cliente.nome}`} />
      </div>
      <div className="scroll-x">
        <table className="tbl gst-tbl gst-empilha-media">
          <thead>
            <tr>
              <th scope="col" className="l">
                Pessoa
              </th>
              <th scope="col" className="l">
                Perfil
              </th>
              <th scope="col" className="l">
                Outras empresas
              </th>
              <th scope="col" className="l">
                Sessão cai após
              </th>
              <th scope="col" className="l">
                Situação
              </th>
              <th scope="col">Painéis que vê</th>
              <th scope="col">
                <span className="visualmente-oculto">Ações</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {usuarios.map((u) => (
              <tr key={u.id}>
                <td className="l">
                  <CelulaPessoa usuario={u} />
                </td>
                <td className="l gst-quebra" data-rotulo="Perfil">
                  {u.perfil.rotulo}
                </td>
                <td className="l" data-rotulo="Outras empresas">
                  <Empresas itens={u.outrosClientes} vazio="só esta" />
                </td>
                <td className="l" data-rotulo="Sessão cai após">
                  <SessaoDaPessoa usuario={u} sessoes={sessoes} />
                </td>
                <td className="l" data-rotulo="Situação">
                  <CelulaSituacao situacao={u.situacao} />
                </td>
                <td data-rotulo="Painéis que vê">{u.paineisQueVe}</td>
                <td className="gst-acoes-linha">
                  <BotaoConvite usuario={u} />
                  <button
                    type="button"
                    className="link"
                    aria-label={`Editar ${u.nome}`}
                    onClick={() => setEditando(u.id)}
                  >
                    Editar
                  </button>
                </td>
              </tr>
            ))}
            {usuarios.length === 0 && (
              <tr>
                <td colSpan={7} className="l gst-vazio">
                  Ninguém de {cliente.nome} tem acesso ainda.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {emEdicao && gestao.data && (
        <GavetaUsuario
          key={emEdicao.id}
          usuario={emEdicao}
          gestao={gestao.data}
          onFechar={() => setEditando(null)}
        />
      )}
    </section>
  );
}

/** Uma coluna da matriz: um perfil (vale para todos dele) ou uma pessoa do perfil por pessoa. */
interface ColunaDaMatriz {
  id: string;
  // quem aparece no rótulo da chave ("Cliente principal vê Vendas", "Ana Souza vê Vendas")
  rotulo: string;
  // embaixo do nome da pessoa: a situação quando não está ativa
  sub: string | null;
  fixo: boolean;
  pessoa: boolean;
}

/** Uma marca da matriz: se a coluna vê o painel ou, nos painéis com a chave, se vê os nomes. */
interface MarcaDaMatriz {
  chave: 've' | 'nomes';
  coluna: string;
  pessoa: boolean;
  codigo: string;
  ligada: boolean;
}

function Matriz({ slug, acesso }: { slug: string; acesso: MatrizDeAcesso }) {
  const gravar = useGravarGestao((gestao, m: MarcaDaMatriz) => {
    if (m.pessoa) {
      return m.chave === 've'
        ? gestao.salvarAcessoDaPessoa(slug, m.coluna, m.codigo, m.ligada)
        : gestao.salvarNomesDaPessoa(slug, m.coluna, m.codigo, m.ligada);
    }
    return m.chave === 've'
      ? gestao.salvarAcessoDoPerfil(slug, m.coluna, m.codigo, m.ligada)
      : gestao.salvarNomesDoPerfil(slug, m.coluna, m.codigo, m.ligada);
  }, 'acesso');
  const gravando = gravar.isPending ? gravar.variables : undefined;
  // o valor que a chave mostra: o pedido em curso, se for dela; senão, o que veio da API
  const valor = (chave: MarcaDaMatriz['chave'], c: ColunaDaMatriz, linha: LinhaDaMatriz) => {
    if (gravando?.chave === chave && gravando.coluna === c.id && gravando.codigo === linha.codigo) {
      return gravando.ligada;
    }
    return (chave === 've' ? linha.ve : linha.nomes)?.[c.id] ?? false;
  };

  // sem `pessoas` (a API antiga), todo perfil é uma coluna de `perfis`
  const pessoas = acesso.pessoas ?? null;
  const colunasPerfis: ColunaDaMatriz[] = acesso.perfis.map((p) => ({
    id: p.id,
    rotulo: p.rotulo,
    sub: null,
    fixo: p.fixo,
    pessoa: false,
  }));
  const colunasPessoas: ColunaDaMatriz[] = (pessoas?.itens ?? []).map((p) => ({
    id: p.id,
    rotulo: p.nome,
    sub: p.sub,
    fixo: false,
    pessoa: true,
  }));
  const colunas = [...colunasPerfis, ...colunasPessoas];
  // com o grupo das pessoas, o cabeçalho tem duas linhas: os perfis ocupam as duas
  const duasLinhas = colunasPessoas.length > 0;
  const temNomes = acesso.linhas.some((l) => l.nomes);
  const fixos = acesso.perfis
    .filter((p) => p.fixo)
    .map((p) => p.rotulo)
    .join(' e ');

  return (
    <section className="gst-cartao" aria-labelledby="gst-matriz-titulo" aria-busy={gravar.isPending}>
      <h2 id="gst-matriz-titulo">
        {pessoas
          ? 'O que cada perfil e cada pessoa enxerga nesta empresa'
          : 'O que cada perfil enxerga nesta empresa'}
      </h2>
      <p className="sub">
        Os perfis são iguais para todas as empresas; aqui se define, para esta, quais painéis cada perfil vê.
        {pessoas && ` ${pessoas.rotulo} é marcado pessoa a pessoa: cada uma tem a sua coluna.`} Só aparecem os
        painéis ligados.
      </p>
      {gravar.isError && (
        <p className="gst-erro" role="alert">
          {erroDaGravacao(gravar.error)}
        </p>
      )}
      <div className="scroll-x">
        <table className="tbl gst-tbl gst-matriz gst-empilha-media">
          <thead>
            <tr>
              <th scope="col" className="l" rowSpan={duasLinhas ? 2 : undefined}>
                Painel
              </th>
              {colunasPerfis.map((c) => (
                <th key={c.id} scope="col" className="c" rowSpan={duasLinhas ? 2 : undefined}>
                  {c.rotulo}
                </th>
              ))}
              {duasLinhas && (
                <th scope="colgroup" colSpan={colunasPessoas.length} className="c gst-matriz-grupo">
                  {pessoas?.rotulo}
                </th>
              )}
            </tr>
            {duasLinhas && (
              <tr>
                {colunasPessoas.map((c) => (
                  <th key={c.id} scope="col" className="c gst-matriz-pessoa">
                    {c.rotulo}
                    {c.sub && (
                      <>
                        {' '}
                        <span className="gst-matriz-sub">{c.sub}</span>
                      </>
                    )}
                  </th>
                ))}
              </tr>
            )}
          </thead>
          <tbody>
            {acesso.linhas.map((linha) => (
              <Fragment key={linha.codigo}>
                <tr>
                  <th scope="row" className="l forte">
                    {linha.nome}
                  </th>
                  {colunas.map((c) => (
                    <td key={c.id} className="c" data-rotulo={c.rotulo}>
                      <Chave
                        rotulo={`${c.rotulo} vê ${linha.nome}`}
                        ocultarRotulo
                        ligada={valor('ve', c, linha)}
                        desabilitada={c.fixo || gravar.isPending}
                        onMudar={(ligada) =>
                          gravar.mutate({
                            chave: 've',
                            coluna: c.id,
                            pessoa: c.pessoa,
                            codigo: linha.codigo,
                            ligada,
                          })
                        }
                      />
                    </td>
                  ))}
                </tr>
                {linha.nomes && (
                  <tr className="gst-matriz-nomes">
                    <th scope="row" className="l">
                      Vê os nomes
                    </th>
                    {colunas.map((c) => (
                      <td key={c.id} className="c" data-rotulo={c.rotulo}>
                        {/* a chave só existe onde a coluna vê o painel */}
                        {valor('ve', c, linha) && (
                          <Chave
                            rotulo={`${c.rotulo} vê os nomes em ${linha.nome}`}
                            ocultarRotulo
                            ligada={valor('nomes', c, linha)}
                            desabilitada={c.fixo || gravar.isPending}
                            onMudar={(ligada) =>
                              gravar.mutate({
                                chave: 'nomes',
                                coluna: c.id,
                                pessoa: c.pessoa,
                                codigo: linha.codigo,
                                ligada,
                              })
                            }
                          />
                        )}
                      </td>
                    ))}
                  </tr>
                )}
              </Fragment>
            ))}
            {acesso.linhas.length === 0 && (
              <tr>
                <td colSpan={colunas.length + 1} className="l gst-vazio">
                  Nenhum painel ligado nesta empresa.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {pessoas && (
        <p className="note">
          {colunasPessoas.length === 0 && `Ninguém com o perfil ${pessoas.rotulo} nesta empresa. `}
          Quem entrar como {pessoas.rotulo} ganha uma coluna aqui e começa sem nenhum painel. Trocar a pessoa
          de perfil ou tirá-la da empresa apaga as marcas dela.
        </p>
      )}
      {fixos && (
        <p className="note">
          {fixos} vê tudo e não pode ser alterado. Painel ligado sem nenhum outro perfil
          {pessoas ? ' ou pessoa' : ''} marcado só é visto por {fixos}: serve para validar antes de liberar ao
          cliente.
        </p>
      )}
      {temNomes && (
        <p className="note">
          &quot;Vê os nomes&quot; libera os nomes das pessoas no painel. Tirar o painel do perfil
          {pessoas ? ' ou da pessoa' : ''} apaga essa marca: ao pôr de volta, o painel volta sem nomes.
        </p>
      )}
    </section>
  );
}
