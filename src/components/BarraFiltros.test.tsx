import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { BarraFiltros, type FiltroDef } from './BarraFiltros';

const PERIODO: FiltroDef = {
  id: 'periodo',
  rotulo: 'Período',
  opcoes: ['Dezembro de 2026', 'Novembro de 2026', 'Outubro de 2026'],
  padrao: 'Dezembro de 2026',
  setas: { voltar: 'Voltar um mês', avancar: 'Avançar um mês' },
};

function Barra({ filtros }: { filtros: FiltroDef[] }) {
  const [valores, setValores] = useState<Record<string, string>>({});
  return (
    <BarraFiltros
      filtros={filtros}
      valores={valores}
      onMudar={(id, v) => setValores((atual) => ({ ...atual, [id]: v }))}
      onLimpar={() => setValores({})}
    />
  );
}

describe('BarraFiltros', () => {
  it('as setas do período vão ao mês vizinho e param nas pontas', async () => {
    const user = userEvent.setup();
    render(<Barra filtros={[PERIODO]} />);
    const voltar = screen.getByRole('button', { name: 'Voltar um mês' });
    const avancar = screen.getByRole('button', { name: 'Avançar um mês' });
    const chip = screen.getByRole('button', { name: /Período/ });

    expect(avancar).toBeDisabled();
    await user.click(voltar);
    expect(chip).toHaveTextContent('Novembro de 2026');
    await user.click(voltar);
    expect(chip).toHaveTextContent('Outubro de 2026');
    expect(voltar).toBeDisabled();
    await user.click(avancar);
    expect(chip).toHaveTextContent('Novembro de 2026');
  });

  it('filtro sem setas fica só com o chip', () => {
    const semSetas: FiltroDef = { ...PERIODO, setas: undefined };
    render(<Barra filtros={[semSetas]} />);
    expect(screen.queryByRole('button', { name: 'Voltar um mês' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Período/ })).toBeInTheDocument();
  });

  it('o menu tem altura máxima e abre com o foco no item marcado', async () => {
    const user = userEvent.setup();
    render(<Barra filtros={[PERIODO]} />);
    await user.click(screen.getByRole('button', { name: 'Voltar um mês' }));
    await user.click(screen.getByRole('button', { name: /Período/ }));
    const menu = screen.getByRole('menu', { name: 'Período' });
    expect(menu.style.maxHeight).toContain('360px');
    expect(screen.getByRole('menuitemradio', { name: 'Novembro de 2026' })).toHaveFocus();
  });

  describe('calendário de meses', () => {
    const CALENDARIO: FiltroDef = {
      ...PERIODO,
      opcoes: ['Fevereiro de 2026', 'Janeiro de 2026', 'Dezembro de 2025', 'Outubro de 2025'],
      meses: ['2026-02', '2026-01', '2025-12', '2025-10'],
      padrao: 'Fevereiro de 2026',
    };
    const abrir = async (user: ReturnType<typeof userEvent.setup>) => {
      await user.click(screen.getByRole('button', { name: /Período/ }));
      return screen.getByRole('menu', { name: 'Período' });
    };

    it('abre no ano do mês marcado, com só os meses com dados clicáveis', async () => {
      const user = userEvent.setup();
      render(<Barra filtros={[CALENDARIO]} />);
      const menu = await abrir(user);
      expect(within(menu).getByText('2026')).toBeInTheDocument();
      const meses = within(menu).getAllByRole('menuitemradio');
      expect(meses.map((m) => m.textContent)).toEqual(['Jan', 'Fev']);
      expect(within(menu).getByRole('menuitemradio', { name: 'Fevereiro de 2026' })).toHaveFocus();
      expect(within(menu).getByText('Mar')).toHaveAttribute('aria-hidden', 'true');
      expect(within(menu).getByRole('button', { name: 'Ano seguinte' })).toBeDisabled();
    });

    it('troca o ano pela seta e escolhe o mês', async () => {
      const user = userEvent.setup();
      render(<Barra filtros={[CALENDARIO]} />);
      const menu = await abrir(user);
      await user.click(within(menu).getByRole('button', { name: 'Ano anterior' }));
      expect(within(menu).getByText('2025')).toBeInTheDocument();
      expect(within(menu).getByRole('button', { name: 'Ano anterior' })).toBeDisabled();
      expect(within(menu).getByRole('menuitemradio', { name: 'Outubro de 2025' })).toHaveFocus();
      await user.click(within(menu).getByRole('menuitemradio', { name: 'Outubro de 2025' }));
      expect(screen.queryByRole('menu')).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Período/ })).toHaveTextContent('Outubro de 2025');
    });

    it('teclado: setas andam pelos meses com dados, PageUp troca o ano e Esc fecha', async () => {
      const user = userEvent.setup();
      render(<Barra filtros={[CALENDARIO]} />);
      const menu = await abrir(user);
      await user.keyboard('{ArrowLeft}');
      expect(within(menu).getByRole('menuitemradio', { name: 'Janeiro de 2026' })).toHaveFocus();
      await user.keyboard('{PageUp}');
      expect(within(menu).getByRole('menuitemradio', { name: 'Outubro de 2025' })).toHaveFocus();
      await user.keyboard('{ArrowRight}');
      expect(within(menu).getByRole('menuitemradio', { name: 'Dezembro de 2025' })).toHaveFocus();
      await user.keyboard('{Escape}');
      expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    });
  });
});
