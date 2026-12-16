import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { GraficoCombo } from '../contracts/painel';
import { Combo } from './Combo';

type Ponto = GraficoCombo['pontos'][number];

/** Desenha os pontos e devolve se cada coluna saiu laranja (classe `warn`) ou azul. */
const cores = (pontos: Omit<Ponto, 'valor'>[]) => {
  const grafico: GraficoCombo = {
    tipo: 'combo',
    unidade: 'brl',
    nomes: { valor: 'Comprado' },
    pontos: pontos.map((p, i) => ({ valor: 100 + i, ...p })),
  };
  render(<Combo grafico={grafico} aria="Compras" />);
  const svg = screen.getByRole('img', { name: 'Compras' });
  return [...svg.querySelectorAll('rect.cb')].map((r) => (r.classList.contains('warn') ? 'laranja' : 'azul'));
};

describe('Combo', () => {
  it('a `cor` da API vale no lugar do status', () => {
    expect(
      cores([
        { rotulo: 'jan', cor: 'azul', status: 'atencao' },
        { rotulo: 'fev', cor: 'laranja' },
      ]),
    ).toEqual(['azul', 'laranja']);
  });

  it('números das barras e da linha não se encostam: um a cada tanto, com o último mês sempre', () => {
    // 600 px no teste e 24 meses: 24,7 px por barra, menos que um "20,3 mi" (~48 px)
    const grafico: GraficoCombo = {
      tipo: 'combo',
      unidade: 'brl',
      nomes: { valor: 'Receita', linha: 'Margem' },
      escalaLinha: { unidade: 'pct' },
      pontos: Array.from({ length: 24 }, (_, i) => ({
        rotulo: `m${i}`,
        valor: 18_000_000 + (i % 5) * 1_100_000,
        linha: 5 + (i % 3) * 0.4,
      })),
    };
    render(<Combo grafico={grafico} aria="Resultado" />);
    const svg = screen.getByRole('img', { name: 'Resultado' });
    for (const classe of ['cv', 'cpt']) {
      const textos = [...svg.querySelectorAll(`text.${classe}`)];
      const xs = textos.map((t) => Number(t.getAttribute('x')));
      const largura = Math.max(...textos.map((t) => t.textContent!.length)) * 6;
      expect(textos.length).toBeGreaterThan(1);
      expect(textos.length).toBeLessThan(24);
      xs.slice(1).forEach((x, i) => expect(x - xs[i]!).toBeGreaterThanOrEqual(largura));
      // o último mês (m23) sempre tem número: o x dele é o maior possível
      expect(Math.max(...xs)).toBeGreaterThan(560);
    }
  });

  it('sem `cor` (ausente ou null), segue o status, como no Resultado', () => {
    expect(
      cores([
        { rotulo: 'jan', status: 'atencao' },
        { rotulo: 'fev' },
        { rotulo: 'mar', cor: null, status: 'atencao' },
        { rotulo: 'abr', cor: null },
      ]),
    ).toEqual(['laranja', 'azul', 'laranja', 'azul']);
  });
});
