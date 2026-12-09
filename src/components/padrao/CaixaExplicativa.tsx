import { useEffect, type CSSProperties, type ReactNode, type Ref } from 'react';
import type { TendenciaVgx } from '../../contracts/padrao';
import type { Status } from '../../contracts/visaoGeral';
import { LinkParaTela } from '../../screens/paineis/LinkParaTela';
import { idDaCaixa } from './caixas';
import { Minigrafico } from './Minigrafico';
import './CaixaExplicativa.css';

interface Props {
  /** o id de quem abriu a caixa (o mesmo de `propsClicavel`) */
  id: string;
  titulo: string;
  /** parágrafos, na ordem (os vazios não aparecem) */
  textos?: (string | null | undefined)[];
  /** a série do gráfico ampliado (150 px), com o último ponto no `status` */
  tendencia?: TendenciaVgx | null;
  status?: Status | null;
  /** depois do gráfico e antes da regra (a chave Mês/Acumulado, um detalhe do dia) */
  children?: ReactNode;
  /** "Como o status é dado:" */
  regra?: string | null;
  /** tela do link "Ver painel →" (só aparece se a tela existe e é da pessoa) */
  telaDestino?: string | null;
  /** fecha; com `devolverFoco`, o foco volta a quem abriu (Esc e ×) */
  onFechar: (devolverFoco: boolean) => void;
  className?: string;
  style?: CSSProperties;
  ref?: Ref<HTMLDivElement>;
}

/**
 * A caixa explicativa do padrão M3.8 (manual 5.7): título em Saira 16, os textos em 14 px, o gráfico
 * ampliado, "Como o status é dado:" e o link verde "Ver painel →". Quem a abre decide onde ela fica
 * (embaixo da linha de cartões, da linha de números, do cabeçalho do cartão grande). Esc ou × fecham e
 * devolvem o foco. Os textos vêm prontos da API.
 */
export function CaixaExplicativa({
  id,
  titulo,
  textos = [],
  tendencia,
  status,
  children,
  regra,
  telaDestino,
  onFechar,
  className = '',
  style,
  ref,
}: Props) {
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onFechar(true);
    };
    document.addEventListener('keydown', tecla);
    return () => document.removeEventListener('keydown', tecla);
  }, [onFechar]);

  return (
    <div
      ref={ref}
      id={idDaCaixa(id)}
      className={`vgx-cx vgx-entra ${className}`.trim()}
      role="region"
      aria-label={`Sobre ${titulo}`}
      style={style}
    >
      <div className="vgx-cx-h">
        <b>{titulo}</b>
        <button type="button" className="vgx-cx-x" aria-label="Fechar" onClick={() => onFechar(true)}>
          ×
        </button>
      </div>
      {textos.filter(Boolean).map((t, i) => (
        <p key={i}>{t}</p>
      ))}
      {tendencia && tendencia.real.length > 1 && (
        <div className="vgx-cx-g">
          <span className="vgx-cx-cap">Últimos {tendencia.real.length} meses · passe o mouse nos pontos</span>
          <Minigrafico tendencia={tendencia} status={status} alto={150} />
        </div>
      )}
      {children}
      {regra && (
        <p className="vgx-cx-regra">
          <b>Como o status é dado: </b>
          {regra}
        </p>
      )}
      {telaDestino && (
        <LinkParaTela link={{ rotulo: 'Ver painel →', tela: telaDestino }} className="link vgx-cx-go" />
      )}
    </div>
  );
}
