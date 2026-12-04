import { erroDaGravacao } from './apoio';

// Partes comuns às gavetas da Gestão (empresa nova, editar empresa, unidade, convite, usuário).

interface PropsCampoTexto {
  /** id do campo; a mensagem de erro e a dica usam `${id}-erro` e `${id}-dica` */
  id: string;
  rotulo: string;
  valor: string;
  onMudar: (valor: string) => void;
  /** a mensagem do campo inválido (no lugar da dica); sem ela, o campo está válido */
  erro?: string | null;
  /** a nota embaixo do campo, quando ele está válido */
  dica?: string;
  tipo?: 'text' | 'email';
  maxLength?: number;
}

/** Campo de texto com rótulo, o erro de validação ligado ao campo (aria) e a dica opcional. */
export function CampoTexto({
  id,
  rotulo,
  valor,
  onMudar,
  erro,
  dica,
  tipo = 'text',
  maxLength = 120,
}: PropsCampoTexto) {
  const descricao = erro ? `${id}-erro` : dica ? `${id}-dica` : undefined;
  return (
    <div className="gst-campo">
      <label htmlFor={id}>{rotulo}</label>
      <input
        id={id}
        type={tipo}
        autoComplete="off"
        maxLength={maxLength}
        value={valor}
        aria-invalid={erro ? true : undefined}
        aria-describedby={descricao}
        onChange={(e) => onMudar(e.target.value)}
      />
      {erro ? (
        <span id={`${id}-erro`} className="gst-campo-erro" role="alert">
          {erro}
        </span>
      ) : (
        dica && (
          <span id={`${id}-dica`} className="gst-dica">
            {dica}
          </span>
        )
      )}
    </div>
  );
}

/** O erro de uma gravação, no rodapé da gaveta. */
export function ErroNaGaveta({ erro }: { erro: unknown }) {
  return (
    <p className="gst-erro gst-gaveta-erro" role="alert">
      {erroDaGravacao(erro)}
    </p>
  );
}

interface PropsRodapeGravar {
  /** a gravação (useGravarGestao): o erro aparece e o botão espera enquanto ela anda */
  gravacao: { isError: boolean; error: unknown; isPending: boolean };
  /** o texto do botão de gravar */
  acao: string;
  onGravar: () => void;
  onCancelar: () => void;
}

/** Rodapé de gaveta que grava: o erro da gravação, "Cancelar" e o botão de gravar. */
export function RodapeGravar({ gravacao, acao, onGravar, onCancelar }: PropsRodapeGravar) {
  return (
    <>
      {gravacao.isError && <ErroNaGaveta erro={gravacao.error} />}
      <button type="button" className="btn fantasma" onClick={onCancelar}>
        Cancelar
      </button>
      <button type="button" className="btn" disabled={gravacao.isPending} onClick={onGravar}>
        {acao}
      </button>
    </>
  );
}
