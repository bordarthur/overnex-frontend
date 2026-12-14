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
