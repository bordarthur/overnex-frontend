import { Fragment } from 'react';
import { useGravarGestao } from '../../api/useGestao';
import { Pill } from '../../components/Pill';
import { Selecao } from '../../components/Selecao';
import type {
  ConvitePedido,
  ItemCliente,
  OpcaoSessao,
  Situacao,
  UsuarioGestao,
} from '../../contracts/gestao';
import { erroDaGravacao, sessoesDoPerfil } from './apoio';
import './partesUsuarios.css';

/** Nome e e-mail, na primeira coluna das tabelas de pessoas. */
export function CelulaPessoa({ usuario }: { usuario: UsuarioGestao }) {
  return (
    <div className="gst-pessoa">
      <b>{usuario.nome}</b>
      <span>
        <EmailQuebravel email={usuario.email} />
      </span>
    </div>
  );
}

/**
 * O e-mail pode quebrar depois do "@" e antes de cada ponto, nunca no meio de um pedaço: a coluna fica
 * estreita sem a tabela rolar para o lado.
 */
function EmailQuebravel({ email }: { email: string }) {
  const pedacos = email.split(/(?=\.)|(?<=@)/);
  return pedacos.map((p, i) => (
    <Fragment key={i}>
      {i > 0 && <wbr />}
      {p}
    </Fragment>
  ));
}

/** A situação (pílula) e, embaixo, desde quando ("último acesso hoje, 9h14"). */
export function CelulaSituacao({ situacao }: { situacao: Situacao }) {
  return (
    <div className="gst-situacao">
      <Pill status={situacao.status} rotulo={situacao.rotulo} />
      {situacao.quando && <span>{situacao.quando}</span>}
      {/* por que o convite não saiu */}
      {situacao.detalhe && <span>{situacao.detalhe}</span>}
    </div>
  );
}

/**
 * O botão de mandar o convite de novo, na linha da pessoa: só quando a API manda `convite`, com o
 * rótulo dela ("Reenviar convite", "Tentar de novo"). Depois do pedido, a lista volta com o convite
 * na fila e sem o botão; a recusa da API aparece embaixo.
 */
export function BotaoConvite({ usuario }: { usuario: UsuarioGestao }) {
  const reenviar = useGravarGestao<void, ConvitePedido>((gestao) => gestao.reenviarConvite(usuario.id));
  if (!usuario.convite) return null;

  return (
    <>
      <button
        type="button"
        className="link"
        aria-label={`${usuario.convite.rotulo}: ${usuario.nome}`}
        disabled={reenviar.isPending}
        onClick={() => reenviar.mutate()}
      >
        {usuario.convite.rotulo}
      </button>
      {reenviar.isError && (
        <span className="gst-sessao-erro" role="alert">
          {erroDaGravacao(reenviar.error)}
        </span>
      )}
    </>
  );
}

/** Empresas como etiquetas; sem nenhuma, o texto de `vazio`. */
export function Empresas({ itens, vazio }: { itens: ItemCliente[]; vazio: string }) {
  if (itens.length === 0) return <span className="gst-vazio">{vazio}</span>;
  return (
    <>
      {itens.map((c) => (
        <span key={c.slug} className="gst-empresa">
          {c.nome}
        </span>
      ))}
    </>
  );
}

/**
 * "Sessão cai após", na linha da pessoa: trocar grava na hora. Quem está desativado não muda.
 * A API recusa o que não pode (mais de 12 h fora do Admin BORD) e o texto dela aparece embaixo.
 */
export function SessaoDaPessoa({ usuario, sessoes }: { usuario: UsuarioGestao; sessoes: OpcaoSessao[] }) {
  const gravar = useGravarGestao(
    (gestao, minutos: number) => gestao.salvarSessaoDoUsuario(usuario.id, minutos),
    'acesso',
  );
  const minutos = gravar.isPending ? gravar.variables : usuario.sessaoMinutos;
  const opcoes = sessoesDoPerfil(sessoes, usuario.perfil.id).map((s) => ({
    id: String(s.minutos),
    rotulo: s.rotulo,
  }));
  // um tempo fora da lista (gravado por outro caminho) aparece como está
  if (!opcoes.some((o) => o.id === String(minutos)))
    opcoes.push({ id: String(minutos), rotulo: `${minutos} min` });

  return (
    <div className="gst-sessao">
      <Selecao
        rotulo={`Sessão de ${usuario.nome}`}
        opcoes={opcoes}
        valor={String(minutos)}
        desabilitada={usuario.situacao.id === 'inativo' || gravar.isPending}
        onMudar={(id) => gravar.mutate(Number(id))}
      />
      {gravar.isError && (
        <span className="gst-sessao-erro" role="alert">
          {erroDaGravacao(gravar.error)}
        </span>
      )}
    </div>
  );
}
