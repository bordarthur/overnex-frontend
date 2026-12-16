import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { nomeMesCurto, partesDoMes } from '../format';

interface PropsCalendario {
  /** rótulos dos meses com dados ("Dezembro de 2026"), na ordem da API */
  opcoes: string[];
  /** ids AAAA-MM das mesmas opções, na mesma ordem */
  meses: string[];
  valor: string;
  onEscolher: (valor: string) => void;
}

const DOZE = Array.from({ length: 12 }, (_, k) => k + 1);

/**
 * Calendário de meses no menu do Período: o ano com setas e a grade 3×4. Só os meses com dados
 * (os da API) são clicáveis; os outros ficam apagados. Teclado: setas andam pela grade (para cima e
 * para baixo de 3 em 3), Home e End vão ao primeiro e ao último mês, PageUp e PageDown trocam o ano.
 */
export function CalendarioMeses({ opcoes, meses, valor, onEscolher }: PropsCalendario) {
  const rotuloDe = new Map(meses.map((id, i) => [id, opcoes[i] ?? id]));
  const anos = [...new Set(meses.map((id) => partesDoMes(id).ano))].sort();
  const idMarcado = meses[opcoes.indexOf(valor)];
  const [ano, setAno] = useState(idMarcado ? partesDoMes(idMarcado).ano : (anos[anos.length - 1] ?? ''));
  const grade = useRef<HTMLDivElement>(null);
  const focarAoTrocar = useRef(false);
  const posicao = anos.indexOf(ano);
  const anterior = posicao > 0 ? anos[posicao - 1] : undefined;
  const seguinte = anos[posicao + 1];

  const trocarAno = (novo: string | undefined) => {
    if (!novo) return;
    focarAoTrocar.current = true;
    setAno(novo);
  };
  // Trocou o ano: o foco vai ao mês marcado, se for deste ano, ou ao primeiro com dados.
  useEffect(() => {
    if (!focarAoTrocar.current) return;
    focarAoTrocar.current = false;
    const caixa = grade.current;
    (
      caixa?.querySelector<HTMLButtonElement>('[aria-checked="true"]') ??
      caixa?.querySelector<HTMLButtonElement>('[role="menuitemradio"]')
    )?.focus();
  }, [ano]);

  const teclado = (e: KeyboardEvent<HTMLDivElement>) => {
    const itens = Array.from(
      grade.current?.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]') ?? [],
    );
    const mesDe = (el: Element | null | undefined) => Number((el as HTMLElement | null)?.dataset.mes ?? 0);
    const atual = mesDe(document.activeElement);
    const ir = (el: HTMLButtonElement | undefined) => {
      e.preventDefault();
      el?.focus();
    };
    // o próximo mês com dados andando `passo` casas na grade; sem nenhum, fica onde está
    const andar = (passo: number) =>
      ir(
        (passo > 0 ? itens : [...itens].reverse()).find((el) => {
          const d = mesDe(el) - atual;
          return passo > 0 ? d > 0 && d % passo === 0 : d < 0 && d % passo === 0;
        }),
      );
    if (e.key === 'ArrowRight') andar(1);
    else if (e.key === 'ArrowLeft') andar(-1);
    else if (e.key === 'ArrowDown') andar(3);
    else if (e.key === 'ArrowUp') andar(-3);
    else if (e.key === 'Home') ir(itens[0]);
    else if (e.key === 'End') ir(itens[itens.length - 1]);
    else if (e.key === 'PageUp') {
      e.preventDefault();
      trocarAno(anterior);
    } else if (e.key === 'PageDown') {
      e.preventDefault();
      trocarAno(seguinte);
    }
  };

  return (
    <>
      <div className="cal-ano">
        <button
          type="button"
          className="seta"
          aria-label="Ano anterior"
          tabIndex={-1}
          disabled={!anterior}
          onClick={() => trocarAno(anterior)}
        >
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M10 4L6 8l4 4" />
          </svg>
        </button>
        <span className="cal-ano-n" aria-live="polite">
          {ano}
        </span>
        <button
          type="button"
          className="seta"
          aria-label="Ano seguinte"
          tabIndex={-1}
          disabled={!seguinte}
          onClick={() => trocarAno(seguinte)}
        >
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M6 4l4 4-4 4" />
          </svg>
        </button>
      </div>
      <div ref={grade} className="cal-grade" role="group" aria-label={ano} onKeyDown={teclado}>
        {DOZE.map((mes) => {
          const id = `${ano}-${String(mes).padStart(2, '0')}`;
          const rotulo = rotuloDe.get(id);
          const curto = nomeMesCurto(mes);
          return rotulo ? (
            <button
              key={id}
              type="button"
              role="menuitemradio"
              aria-checked={rotulo === valor}
              aria-label={rotulo}
              tabIndex={-1}
              data-mes={mes}
              onClick={() => onEscolher(rotulo)}
            >
              {curto}
            </button>
          ) : (
            <span key={id} className="vazio" title="Sem dados" aria-hidden="true">
              {curto}
            </span>
          );
        })}
      </div>
    </>
  );
}
