import { useEffect, useRef, type KeyboardEvent } from 'react';
import { useAuth, useAvisoInatividade } from '../auth/auth';
import { minutosESegundos } from '../screens/login/apoio';
import { prenderTab } from '../components/foco';
import './AvisoInatividade.css';

/**
 * Aviso que aparece pouco antes de a sessão cair por inatividade. Só "Continuar conectado"
 * (ou Esc) fecha: mexer o mouse por cima não conta, para ninguém fechar sem ver.
 */
export function AvisoInatividade() {
  const { sair } = useAuth();
  const { restanteS, continuar: continuarConectado } = useAvisoInatividade();
  const aberto = restanteS !== null;
  const caixa = useRef<HTMLDivElement>(null);
  const continuar = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!aberto) return;
    const antes = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    continuar.current?.focus();
    return () => antes?.focus();
  }, [aberto]);

  if (!aberto) return null;

  // Prende o Tab dentro do aviso enquanto ele está aberto.
  function tecla(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === 'Escape') return continuarConectado();
    prenderTab(e, caixa.current);
  }

  return (
    <div className="inatividade-fundo">
      <div
        ref={caixa}
        className="inatividade"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="inatividade-titulo"
        aria-describedby="inatividade-texto"
        onKeyDown={tecla}
      >
        <h2 id="inatividade-titulo">Você ainda está aí?</h2>
        <p id="inatividade-texto">Por segurança, a sessão termina depois de um tempo sem uso.</p>
        <p className="inatividade-tempo">
          Termina em <span className="inatividade-contagem">{minutosESegundos(restanteS)}</span>
        </p>
        <div className="inatividade-acoes">
          <button ref={continuar} type="button" className="btn" onClick={continuarConectado}>
            Continuar conectado
          </button>
          <button type="button" className="link" onClick={() => void sair()}>
            Sair agora
          </button>
        </div>
      </div>
    </div>
  );
}
