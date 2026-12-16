import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { CalendarioMeses } from './CalendarioMeses';
import { Chip } from './Chip';
import { useFecharFora } from './foco';
import './BarraFiltros.css';

export interface FiltroDef {
  id: string;
  rotulo: string;
  opcoes: string[];
  padrao: string;
  /**
   * Opções em sequência, da mais recente para a mais antiga (como o período): põe setas ao lado do
   * chip para ir à opção vizinha sem abrir o menu. Os textos são os nomes das setas para o leitor de tela.
   */
  setas?: { voltar: string; avancar: string };
  /** Ids AAAA-MM das opções, na mesma ordem: o menu vira o calendário de meses (ano com setas e grade 3×4). */
  meses?: string[];
}

/** Altura máxima do menu; com mais opções, ele rola por dentro. */
const ALTURA_MENU = 360;

interface PropsBarraFiltros {
  filtros: FiltroDef[];
  valores: Record<string, string>;
  onMudar: (id: string, valor: string) => void;
  onLimpar: () => void;
}

interface MenuAberto {
  id: string;
  left: number;
  top: number;
}

/** Barra de filtros: chips com menu suspenso navegável por teclado (setas, Home, End, Esc). */
export function BarraFiltros({ filtros, valores, onMudar, onLimpar }: PropsBarraFiltros) {
  const [menu, setMenu] = useState<MenuAberto | null>(null);
  const chips = useRef(new Map<string, HTMLButtonElement>());
  const idBase = useId();
  const alterado = filtros.some((f) => (valores[f.id] ?? f.padrao) !== f.padrao);

  const abrir = (id: string) => {
    const r = chips.current.get(id)?.getBoundingClientRect();
    if (!r) return;
    setMenu({ id, left: Math.min(r.left, window.innerWidth - 250), top: r.bottom + 6 });
  };
  const fechar = (devolverFoco: boolean) => {
    if (devolverFoco && menu) chips.current.get(menu.id)?.focus();
    setMenu(null);
  };
  const filtroAberto = menu ? filtros.find((f) => f.id === menu.id) : undefined;

  return (
    <div className="filterbar" role="group" aria-label="Filtros">
      {filtros.map((f) => {
        const valor = valores[f.id] ?? f.padrao;
        const chip = (
          <Chip
            key={f.id}
            ref={(el) => {
              if (el) chips.current.set(f.id, el);
              else chips.current.delete(f.id);
            }}
            rotulo={f.rotulo}
            valor={valor}
            ativo={valor !== f.padrao}
            aberto={menu?.id === f.id}
            idMenu={`${idBase}-menu`}
            onClick={() => (menu?.id === f.id ? fechar(false) : abrir(f.id))}
          />
        );
        if (!f.setas) return chip;
        const i = f.opcoes.indexOf(valor);
        const mais = f.opcoes[i + 1];
        const menos = i > 0 ? f.opcoes[i - 1] : undefined;
        return (
          <span key={f.id} className="chip-setas">
            <button
              type="button"
              className="seta"
              aria-label={f.setas.voltar}
              disabled={i < 0 || !mais}
              onClick={() => mais && onMudar(f.id, mais)}
            >
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M10 4L6 8l4 4" />
              </svg>
            </button>
            {chip}
            <button
              type="button"
              className="seta"
              aria-label={f.setas.avancar}
              disabled={!menos}
              onClick={() => menos && onMudar(f.id, menos)}
            >
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M6 4l4 4-4 4" />
              </svg>
            </button>
          </span>
        );
      })}
      {alterado && (
        <button className="link" type="button" onClick={onLimpar}>
          Limpar filtros
        </button>
      )}
      {menu && filtroAberto && (
        <MenuSuspenso
          key={menu.id}
          id={`${idBase}-menu`}
          filtro={filtroAberto}
          valor={valores[filtroAberto.id] ?? filtroAberto.padrao}
          posicao={menu}
          obterChip={() => chips.current.get(filtroAberto.id) ?? null}
          onEscolher={(v) => {
            onMudar(filtroAberto.id, v);
            fechar(true);
          }}
          onFechar={fechar}
        />
      )}
    </div>
  );
}

interface PropsMenu {
  id: string;
  filtro: FiltroDef;
  valor: string;
  posicao: MenuAberto;
  obterChip: () => HTMLButtonElement | null;
  onEscolher: (valor: string) => void;
  onFechar: (devolverFoco: boolean) => void;
}

function MenuSuspenso({ id, filtro, valor, posicao, obterChip, onEscolher, onFechar }: PropsMenu) {
  const ref = useRef<HTMLDivElement>(null);
  // Callbacks mais recentes, sem refazer os listeners (nem o foco) a cada render do pai.
  const atual = useRef({ obterChip, onFechar });
  useEffect(() => {
    atual.current = { obterChip, onFechar };
  });

  // Foco no item marcado ao abrir, rolando o menu até ele (no meio, quando dá); fecha com clique fora,
  // rolagem da página ou redimensionamento (como o mockup). A rolagem do próprio menu não fecha.
  // O menu é montado de novo a cada abertura (key no pai), então este efeito roda uma vez por abertura.
  useEffect(() => {
    const caixa = ref.current;
    const marcado = caixa?.querySelector<HTMLButtonElement>('[aria-checked="true"]');
    if (!caixa || !marcado) return;
    caixa.scrollTop = marcado.offsetTop - (caixa.clientHeight - marcado.offsetHeight) / 2;
    marcado.focus({ preventScroll: true });
  }, []);
  useFecharFora(
    true,
    () => [ref.current, atual.current.obterChip()],
    () => atual.current.onFechar(false),
  );

  const teclado = (e: KeyboardEvent<HTMLDivElement>) => {
    // no calendário, a grade cuida das setas; aqui só Esc e Tab
    if (filtro.meses) {
      if (e.key === 'Escape') {
        e.preventDefault();
        onFechar(true);
      } else if (e.key === 'Tab') onFechar(false);
      return;
    }
    const itens = Array.from(
      ref.current?.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]') ?? [],
    );
    const atual = itens.indexOf(document.activeElement as HTMLButtonElement);
    const ir = (i: number) => {
      e.preventDefault();
      itens[(i + itens.length) % itens.length]?.focus();
    };
    if (e.key === 'ArrowDown') ir(atual + 1);
    else if (e.key === 'ArrowUp') ir(atual - 1);
    else if (e.key === 'Home') ir(0);
    else if (e.key === 'End') ir(itens.length - 1);
    else if (e.key === 'Escape') {
      e.preventDefault();
      onFechar(true);
    } else if (e.key === 'Tab') onFechar(false);
  };

  return createPortal(
    <div
      ref={ref}
      id={id}
      className={`menu open${filtro.meses ? ' menu-meses' : ''}`}
      role="menu"
      aria-label={filtro.rotulo}
      style={{
        left: posicao.left,
        top: posicao.top,
        maxHeight: `min(${ALTURA_MENU}px, calc(100dvh - ${posicao.top + 16}px))`,
      }}
      onKeyDown={teclado}
    >
      <div className="mh" aria-hidden="true">
        {filtro.rotulo}
      </div>
      {filtro.meses ? (
        <CalendarioMeses opcoes={filtro.opcoes} meses={filtro.meses} valor={valor} onEscolher={onEscolher} />
      ) : (
        filtro.opcoes.map((o) => (
          <button
            key={o}
            type="button"
            role="menuitemradio"
            aria-checked={o === valor}
            tabIndex={-1}
            onClick={() => onEscolher(o)}
          >
            {o}
          </button>
        ))
      )}
    </div>,
    document.body,
  );
}
