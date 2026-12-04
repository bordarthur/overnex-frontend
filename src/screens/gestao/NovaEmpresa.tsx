import { useId, useState } from 'react';
import { useNavigate } from 'react-router';
import { useGravarGestao } from '../../api/useGestao';
import { Gaveta } from '../../components/Gaveta';
import type { NovaEmpresa as CorpoNovaEmpresa } from '../../contracts/gestao';
import { CampoTexto, RodapeGravar } from './partesGaveta';
import './GavetaUsuario.css';

/**
 * O botão "Nova empresa" da barra lateral e a gaveta dele (`POST /api/admin/clientes`): só o nome.
 * Setor, segmento e grupo são de cada unidade (aba Unidades).
 * O identificador (slug) é a API que monta, a partir do nome. A empresa nasce com todas as camadas
 * desligadas e sem pessoas; depois de criada, a gaveta mostra o texto da API e a empresa abre.
 */
export function NovaEmpresa() {
  const [aberta, setAberta] = useState(false);

  return (
    <>
      <button type="button" className="gst-nova" onClick={() => setAberta(true)}>
        <svg
          viewBox="0 0 16 16"
          width="14"
          height="14"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          aria-hidden="true"
        >
          <path d="M8 3v10M3 8h10" strokeLinecap="round" />
        </svg>
        Nova empresa
      </button>
      {aberta && <GavetaNovaEmpresa onFechar={() => setAberta(false)} />}
    </>
  );
}

function GavetaNovaEmpresa({ onFechar }: { onFechar: () => void }) {
  const id = useId();
  const navegar = useNavigate();
  const [nome, setNome] = useState('');
  const [tentou, setTentou] = useState(false);
  const criar = useGravarGestao((api, nova: CorpoNovaEmpresa) => api.criarCliente(nova));
  const semNome = tentou && !nome.trim();

  const aoCriar = () => {
    setTentou(true);
    if (!nome.trim()) return;
    criar.mutate(
      { nome: nome.trim(), slug: null },
      // a empresa abre atrás da gaveta, que fica com o texto da API
      { onSuccess: (criada) => void navegar(`/gestao/empresas/${criada.slug}`) },
    );
  };

  if (criar.isSuccess)
    return (
      <Gaveta
        titulo="Nova empresa"
        onFechar={onFechar}
        rodape={
          <button type="button" className="btn" onClick={onFechar}>
            Concluir
          </button>
        }
      >
        <p className="gst-ok" role="status">
          {criar.data.mensagem}
        </p>
        <div className="gst-pessoa">
          <b>{criar.data.nome}</b>
        </div>
      </Gaveta>
    );

  return (
    <Gaveta
      titulo="Nova empresa"
      onFechar={onFechar}
      rodape={<RodapeGravar gravacao={criar} acao="Criar empresa" onGravar={aoCriar} onCancelar={onFechar} />}
    >
      <p className="gst-dica">A empresa nasce com todas as camadas desligadas e sem pessoas.</p>
      <CampoTexto
        id={`${id}-nome`}
        rotulo="Nome"
        valor={nome}
        onMudar={setNome}
        erro={semNome ? 'Informe o nome da empresa.' : null}
      />
    </Gaveta>
  );
}
