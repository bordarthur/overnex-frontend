import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { criarMockClient } from '../../api/mockClient';
import { renderizarApp } from '../../test/renderizar';

// O Compra × preço (CMP-02) usa a fixture do mockup M3.2.0 (04-compra-preco): 6 seções e 16 itens no
// seletor, e 16 de 412 itens na lista (10 de início), cada um com o histórico e os fornecedores.
const abrir = (rota = '/demo/compra-preco', api = criarMockClient({ atrasoMs: 0 })) => ({
  api,
  user: userEvent.setup(),
  ...renderizarApp(rota, undefined, api),
});
const precoCusto = () => screen.getByRole('article', { name: /Preço e custo, mês a mês/ });
const itens = () => screen.getByRole('article', { name: /Onde a margem caiu/ });

describe('Compra × preço', () => {
  it('abre no grupo Compras, depois de Compras, com o gráfico de preço e custo', async () => {
    abrir();
    expect(await screen.findByRole('heading', { level: 1, name: 'Compra × preço' })).toBeInTheDocument();
    await screen.findByRole('heading', { level: 2, name: /Preço e custo/ });
    const menu = within(screen.getByRole('navigation', { name: 'Painéis' }))
      .getAllByRole('link')
      .map((a) => a.textContent);
    expect(menu.indexOf('Compra × preço')).toBe(menu.indexOf('Compras') + 1);
    expect(within(precoCusto()).getByRole('img', { name: /Preço e custo, mês a mês/ })).toBeInTheDocument();
    // a legenda vem da API
    for (const n of ['Preço médio', 'Custo médio', 'Alta do custo não repassada', 'Mês aberto, até 12/10'])
      expect(within(precoCusto()).getByText(n)).toBeInTheDocument();
    // o recorte não fica na barra de filtros: mora no cartão. E a tela não tem mês nem comparação
    const barra = screen.getByRole('group', { name: 'Filtros' });
    expect(within(barra).queryByRole('button', { name: /^Ver/ })).toBeNull();
    expect(within(barra).queryByRole('button', { name: /Período/ })).toBeNull();
    expect(within(barra).queryByRole('button', { name: /Comparar com/ })).toBeNull();
  });

  it('o seletor procura seção ou item, filtra pela curva A e pede a tela com o recorte', async () => {
    const { api, user } = abrir();
    const consultar = vi.spyOn(api, 'obterPainel');
    await screen.findByRole('heading', { level: 2, name: /Preço e custo/ });
    const chip = within(precoCusto()).getByRole('button', { name: /Ver.*Todas as seções/ });
    await user.click(chip);
    const caixa = screen.getByRole('dialog', { name: 'Escolher: Ver' });
    expect(within(caixa).getByRole('listbox', { name: 'Seções' })).toBeInTheDocument();
    const totalItens = within(within(caixa).getByRole('listbox', { name: 'Itens' })).getAllByRole(
      'option',
    ).length;

    // só os 80% da receita
    await user.click(within(caixa).getByRole('switch', { name: 'Só os itens que fazem 80% da receita' }));
    expect(
      within(within(caixa).getByRole('listbox', { name: 'Itens' })).getAllByRole('option').length,
    ).toBeLessThan(totalItens);

    await user.type(within(caixa).getByRole('searchbox', { name: 'Procurar seção ou item' }), 'picanha');
    await user.click(within(caixa).getByRole('option', { name: /Picanha/ }));
    expect(screen.queryByRole('dialog')).toBeNull();
    await waitFor(() =>
      expect(consultar).toHaveBeenLastCalledWith(
        'demo',
        'compra-preco',
        { recorte: 'picanha' },
        expect.anything(),
      ),
    );
    expect(
      await within(precoCusto()).findByText(/Picanha · Bovinos · preço médio e custo médio por kg/),
    ).toBeInTheDocument();
    expect(within(precoCusto()).getByText('Margem por kg')).toBeInTheDocument();
  });

  it('o seletor fecha com Esc e devolve o foco ao chip', async () => {
    const { user } = abrir();
    await screen.findByRole('heading', { level: 2, name: /Preço e custo/ });
    const chip = within(precoCusto()).getByRole('button', { name: /Ver.*Todas as seções/ });
    await user.click(chip);
    expect(screen.getByRole('searchbox', { name: 'Procurar seção ou item' })).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(chip).toHaveFocus();
  });

  it('o item abre o histórico em reais, os números e os fornecedores', async () => {
    const { user } = abrir();
    await screen.findByRole('heading', { level: 2, name: /Onde a margem caiu/ });
    expect(within(itens()).getByRole('status')).toHaveTextContent('Mostrando 16 de 412 itens');
    await user.selectOptions(within(itens()).getByRole('combobox', { name: 'Seção' }), 'aves');
    expect(within(itens()).getByRole('status')).toHaveTextContent('3 itens');
    await user.selectOptions(within(itens()).getByRole('combobox', { name: 'Seção' }), '');

    await user.click(within(itens()).getByRole('button', { name: /^Contrafilé/ }));
    expect(
      within(itens()).getByRole('heading', { level: 3, name: 'Contrafilé: preço e custo por kg, 12 meses' }),
    ).toBeInTheDocument();
    expect(within(itens()).getByRole('img', { name: /Contrafilé: preço e custo/ })).toBeInTheDocument();
    expect(
      within(itens()).getByRole('heading', { level: 3, name: 'Comprado em 12 meses' }),
    ).toBeInTheDocument();
    expect(within(itens()).getByText('68 t · custo +13,4%')).toHaveClass('t-crit');
    expect(within(itens()).getByText('Para voltar a 25,1%')).toBeInTheDocument();
  });
});
