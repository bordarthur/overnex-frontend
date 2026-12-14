import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { ApiClient } from '../../api/client';
import { abrirTela } from '../../test/renderizar';

// O Compras (CMP-01) usa o demo do back (padrão M3.8): 71 produtos na sugestão (15 de
// início), 14 deles Bovinos, e 131 fornecedores na concentração (10 de início).
const abrir = (rota = '/demo/compras', api?: ApiClient) => abrirTela(rota, api);
const sugestao = () => screen.getByRole('article', { name: /Sugestão de compra/ });
const concentracao = () => screen.getByRole('article', { name: /Concentração de fornecedores/ });
const produtos = () => within(within(sugestao()).getByRole('table')).getAllByRole('row').slice(1);

describe('Compras', () => {
  it('abre no grupo Compras do menu, com os KPIs e os cartões da API', async () => {
    abrir();
    expect(await screen.findByRole('heading', { level: 1, name: 'Compras' })).toBeInTheDocument();
    await screen.findByRole('heading', { level: 2, name: /Sugestão de compra/ });
    expect(screen.getByText('Comprado até 12/10')).toBeInTheDocument();
    // é o retrato de hoje: sem o Período e sem o Comparar com, como o Estoque
    const barra = screen.getByRole('group', { name: 'Filtros' });
    expect(within(barra).queryByRole('button', { name: /Período/ })).toBeNull();
    expect(within(barra).queryByRole('button', { name: /Comparar com/ })).toBeNull();
    for (const t of [/^Compras mês a mês/, /Fornecedores: volume contra prazo/, /Onde negociar prazo/])
      expect(screen.getByRole('heading', { level: 2, name: t })).toBeInTheDocument();
    const menu = within(screen.getByRole('navigation', { name: 'Painéis' }));
    expect(menu.getByRole('link', { name: 'Compras' })).toBeInTheDocument();
  });

  it('o mês a mês pinta cada coluna pela `cor` da API (acima da régua em azul), sem vermelho', async () => {
    abrir();
    await screen.findByRole('heading', { level: 2, name: /^Compras mês a mês/ });
    const mes = screen.getByRole('article', { name: /^Compras mês a mês/ });
    await waitFor(() => expect(mes.querySelectorAll('rect.cb').length).toBeGreaterThan(0));
    // no demo, todo mês passou do orçamento: vem `cor: "azul"`, mesmo com status de atenção
    expect(mes.querySelector('rect.cb.warn')).toBeNull();
    expect(mes.querySelector('rect.cb.bad')).toBeNull();
    expect(mes.querySelector('.legend i.quadrado-azul')).not.toBeNull();
  });

  it('a sugestão: o total, o aviso de caixa, as seções e a busca', async () => {
    const { user } = abrir();
    await screen.findByRole('heading', { level: 2, name: /Sugestão de compra/ });
    expect(within(sugestao()).getByText('R$ 611 mil', { selector: 'b' })).toBeInTheDocument();
    expect(within(sugestao()).getByText('Cabe, mas aperta o caixa.')).toBeInTheDocument();
    expect(produtos()).toHaveLength(15);
    expect(within(sugestao()).getByRole('status')).toHaveTextContent('71 produtos');

    const bovinos = within(sugestao()).getByRole('button', { name: /^Bovinos/ });
    await user.click(bovinos);
    expect(bovinos).toHaveAttribute('aria-pressed', 'true');
    expect(within(sugestao()).getByRole('status')).toHaveTextContent('14 produtos');
    // o total passa a ser o da seção
    expect(within(sugestao()).getByText(/em 14 produtos; ≈ 6.928 kg/)).toBeInTheDocument();

    await user.click(within(sugestao()).getByRole('button', { name: /^Todas/ }));
    await user.type(within(sugestao()).getByRole('searchbox', { name: 'Buscar produto' }), 'picanha');
    expect(produtos()).toHaveLength(1);
    expect(produtos()[0]).toHaveTextContent(/^Picanha/);
  });

  it('o produto abre a conta e o pedido, com os atalhos para o Estoque e o Compra × preço', async () => {
    const { user } = abrir();
    await screen.findByRole('heading', { level: 2, name: /Sugestão de compra/ });
    await user.click(within(sugestao()).getByRole('button', { name: /^Contrafilé/ }));
    expect(within(sugestao()).getByRole('heading', { level: 3, name: 'A conta' })).toBeInTheDocument();
    expect(within(sugestao()).getByRole('heading', { level: 3, name: 'O pedido' })).toBeInTheDocument();
    expect(within(sugestao()).getByText('Frigorífico Boi Bom')).toBeInTheDocument();
    expect(within(sugestao()).getByRole('link', { name: 'Ver no Estoque →' })).toHaveAttribute(
      'href',
      '/demo/estoque',
    );
    expect(within(sugestao()).getByRole('link', { name: 'Preço de compra →' })).toHaveAttribute(
      'href',
      '/demo/compra-preco',
    );

    // o pedido que vence no aperto do caixa leva o aviso
    await user.type(within(sugestao()).getByRole('searchbox', { name: 'Buscar produto' }), 'linguiça');
    await user.click(within(sugestao()).getByRole('button', { name: /^Linguiça toscana/ }));
    expect(within(sugestao()).getByText('Vence quando o caixa está mais apertado.')).toBeInTheDocument();
  });

  it('as duas chaves moram no cartão, e o Simular faturamento pede a tela de novo', async () => {
    const { api, user } = abrir();
    const consultar = vi.spyOn(api, 'obterPainel');
    await screen.findByRole('heading', { level: 2, name: /Sugestão de compra/ });
    expect(within(sugestao()).getByRole('group', { name: 'Horizonte' })).toBeInTheDocument();
    const simular = within(sugestao()).getByRole('group', { name: 'Simular faturamento' });
    // nenhuma das duas fica na barra de filtros
    const barra = screen.getByRole('group', { name: 'Filtros' });
    expect(within(barra).queryByRole('button', { name: /Horizonte|Simular/ })).toBeNull();

    await user.click(within(simular).getByRole('button', { name: '+10%' }));
    await waitFor(() =>
      expect(consultar).toHaveBeenLastCalledWith('demo', 'compras', { simular: 'mais10' }, expect.anything()),
    );
    expect(await within(sugestao()).findByText('Não cabe no caixa.')).toBeInTheDocument();
    await user.click(within(sugestao()).getByRole('button', { name: '30 dias' }));
    await waitFor(() =>
      expect(consultar).toHaveBeenLastCalledWith(
        'demo',
        'compras',
        { horizonte: '30', simular: 'mais10' },
        expect.anything(),
      ),
    );
  });

  it('a concentração mostra os 10 maiores, o corte dos 80% e os outros; a busca procura em todos', async () => {
    const { user } = abrir();
    await screen.findByRole('heading', { level: 2, name: /Concentração de fornecedores/ });
    expect(within(concentracao()).getByText('52%')).toBeInTheDocument();
    expect(within(concentracao()).getByText(/80% das compras até aqui/)).toBeInTheDocument();
    expect(within(concentracao()).getByText('Outros 121 fornecedores')).toBeInTheDocument();
    expect(within(concentracao()).queryByText('Avícola Serra')).toBeNull();

    await user.type(
      within(concentracao()).getByRole('searchbox', { name: 'Buscar fornecedor' }),
      'avicola serra',
    );
    expect(within(concentracao()).getByText('Avícola Serra')).toBeInTheDocument();
    expect(within(concentracao()).queryByText('Outros 121 fornecedores')).toBeNull();
    await user.clear(within(concentracao()).getByRole('searchbox', { name: 'Buscar fornecedor' }));
    await user.type(within(concentracao()).getByRole('searchbox', { name: 'Buscar fornecedor' }), 'xyz');
    expect(within(concentracao()).getByRole('status')).toHaveTextContent('Nenhum fornecedor com esse nome.');
  });
});
