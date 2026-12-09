import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { criarMockClient } from '../../../api/mockClient';
import { renderizarApp } from '../../../test/renderizar';

// Os cartões de Vendas no padrão M3.8 (mockup M3.6.4): o que é próprio deles. O topo (cartões pequenos e a
// linha de números) e as peças comuns têm os testes da base.

const abrir = (cenario?: 'acima-meta') => {
  renderizarApp('/demo/vendas', undefined, criarMockClient({ atrasoMs: 0, cenario }));
  return userEvent.setup();
};
const cartao = (titulo: RegExp) => screen.findByRole('article', { name: titulo });
const legenda = (el: HTMLElement) => el.querySelector('.vgx-leg')?.textContent ?? '';

describe('Vendas no padrão M3.8', () => {
  it('Como o mês está andando: régua com a meta e a projeção, e "Para bater a meta" só quando vem', async () => {
    abrir();
    const andamento = await cartao(/^Como o mês está andando/);
    expect(within(andamento).getByText('Meta R$ 6,90 mi')).toBeInTheDocument();
    expect(within(andamento).getByText('Projeção R$ 6,54 mi')).toBeInTheDocument();
    expect(within(andamento).getByText('Supermeta R$ 7,59 mi')).toBeInTheDocument();
    expect(andamento.querySelector('.vd-rg-t.falta')).not.toBeNull();
    expect(legenda(andamento)).toContain('Para bater a meta');
    expect(andamento.querySelector('.vd-l-nec')).not.toBeNull();
  });

  it('acima da meta: sem a falta na régua, sem a linha vermelha e a nova meta do dia em cinza', async () => {
    abrir('acima-meta');
    const andamento = await cartao(/^Como o mês está andando/);
    expect(andamento.querySelector('.vd-rg-t.falta')).toBeNull();
    expect(legenda(andamento)).not.toContain('Para bater a meta');
    expect(andamento.querySelector('.vd-l-nec')).toBeNull();

    const ritmo = await cartao(/^Ritmo por dia útil/);
    expect(ritmo.querySelector('.vgx-leg .vgx-mk.vd-fut-n')).not.toBeNull();
    expect(ritmo.querySelectorAll('rect.vd-b-fut.neu').length).toBeGreaterThan(0);
    expect(ritmo.querySelector('rect.vd-b-fut.crit')).toBeNull();
    expect(await cartao(/^O que puxa a venda/)).toBeInTheDocument();
  });

  it('Ritmo: a legenda só tem as cores desenhadas e clicar num dia abre o detalhe dele', async () => {
    const user = abrir();
    const ritmo = await cartao(/^Ritmo por dia útil/);
    expect(legenda(ritmo)).toBe('Bateu a metaAbaixo da metaNova metaMeta do dia');
    // 2 dos 7 dias bateram a meta do dia (azul), como diz a leitura
    expect(ritmo.querySelectorAll('rect.vd-col.st.ok')).toHaveLength(2);
    expect(ritmo.querySelectorAll('rect.vd-col.st.warn')).toHaveLength(5);
    expect(within(ritmo).getByText(/Só 2 dos 7 dias bateram a meta do dia/)).toBeInTheDocument();

    const dia = within(ritmo).getByRole('button', { name: 'Abrir Segunda, 05/10' });
    await user.click(dia);
    const caixa = within(ritmo).getByRole('region', { name: 'Sobre Segunda, 05/10' });
    expect(within(caixa).getByRole('table')).toBeInTheDocument();
    expect(dia).toHaveAttribute('aria-expanded', 'true');
    await user.keyboard('{Escape}');
    expect(within(ritmo).queryByRole('region')).toBeNull();
    expect(dia).toHaveFocus();
  });

  it('Os outros meses: a chave troca dias úteis por dias corridos, com os títulos que vieram', async () => {
    const user = abrir();
    const om = await cartao(/^Os outros meses, no mesmo ponto/);
    expect(within(om).getByText('Até o 7º dia útil')).toBeInTheDocument();
    expect(within(om).getByText('Falta agora R$ 4,72 mi')).toBeInTheDocument();
    // o mês corrente: o percentual em cima, arredondado como aparece (94,8 → 95%), e a projeção listrada
    expect(om.querySelectorAll('rect.vd-colp')).toHaveLength(1);

    await user.click(within(om).getByRole('button', { name: 'Dias corridos' }));
    expect(within(om).getByText('Até o dia 12')).toBeInTheDocument();
    expect(within(om).getByText('Do dia 13 ao fim do mês')).toBeInTheDocument();
    expect(within(om).queryByText('Até o 7º dia útil')).toBeNull();
  });

  it('Linhas de produto: a cor da diferença da margem vem da API e a participação é cinza', async () => {
    abrir();
    const linhas = await cartao(/^Linhas de produto/);
    const linha = (nome: string) => within(linhas).getByRole('rowheader', { name: nome }).closest('tr')!;
    const celulas = (nome: string) => linha(nome).querySelectorAll('td');
    expect(celulas('Bovinos')[2]!.firstElementChild).toHaveClass('vd-neutro');
    expect(celulas('Bovinos')[4]!.firstElementChild).toHaveClass('t-crit');
    expect(celulas('Aves')[4]!.firstElementChild).toHaveClass('t-ok');
    expect(within(linha('Total')).getByText('2,18 mi')).toBeInTheDocument();
  });

  it('Canais: a falta só aparece em quem não chega na meta, e a legenda segue', async () => {
    abrir();
    const canais = await cartao(/^Canais/);
    expect(canais.querySelectorAll('.vd-cn-bar .vd-rg-t.falta')).toHaveLength(2);
    expect(legenda(canais)).toBe('VendidoProjeçãoFaltaMeta');
    expect(within(canais).getByText('107%')).toBeInTheDocument();
    expect(within(canais).getByText(/−R\$ 397 mil/)).toHaveClass('t-crit');
  });

  it('12 meses e participação: o mês corrente listrado e a destacada em negrito', async () => {
    abrir();
    const doze = await cartao(/^Vendas nos últimos 12 meses/);
    expect(doze.querySelectorAll('rect.vd-colp')).toHaveLength(2);
    expect(within(doze).getByText('Ticket por cliente')).toBeInTheDocument();

    const part = await cartao(/^Participação de cada linha/);
    // à direita da última barra, o nome e o percentual; a destacada (a primeira série) em negrito
    expect(within(part).getByText('Laticínios 8%')).not.toHaveClass('forte');
    expect(within(part).getByText('Bovinos 34%')).toHaveClass('forte');
  });
});
