import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { criarMockClient, fixturesPainel } from '../../../api/mockClient';
import type {
  CartaoClAbc,
  CartaoClAtendTicket,
  CartaoClCesta,
  CartaoClDiaSemana,
  CartaoClientes,
  CartaoClItens,
  DiaSemana,
} from '../../../contracts/clientes';
import type { PainelPayload } from '../../../contracts/painel';
import { renderizarApp } from '../../../test/renderizar';

// Os cartões de Clientes e pedidos no padrão M3.8 (mockup M3.7.0): o que é próprio deles. O topo
// (cartões pequenos) e as peças comuns têm os testes da base.

const abrir = (payload?: PainelPayload) => {
  renderizarApp(
    '/demo/clientes',
    undefined,
    criarMockClient({
      atrasoMs: 0,
      paineis: payload ? { ...fixturesPainel, clientes: payload } : fixturesPainel,
    }),
  );
  return userEvent.setup();
};
const cartao = (titulo: RegExp) => screen.findByRole('article', { name: titulo });
const legenda = (el: HTMLElement) => el.querySelector('.vgx-leg')?.textContent ?? '';

/** A fixture com um cartão trocado (a resposta enxuta da API). */
function comCartao<T extends CartaoClientes>(tipo: T['tipo'], mudar: (c: T) => T): PainelPayload {
  const base = structuredClone(fixturesPainel.clientes);
  return {
    ...base,
    cartoes: base.cartoes.map((c) =>
      c.tipo === tipo ? mudar(c as unknown as T) : c,
    ) as PainelPayload['cartoes'],
  };
}

describe('Clientes e pedidos no padrão M3.8', () => {
  it('Pedidos e ticket: o mês corrente cheio até hoje e listrado na projeção, a média e o orçado', async () => {
    abrir();
    const at = await cartao(/^Pedidos e ticket médio/);
    expect(legenda(at)).toBe('Outubro até hojeProjeçãoMédia de 12 mesesOrçado');
    expect(at.querySelectorAll('rect.cl-col-ate')).toHaveLength(1);
    expect(at.querySelectorAll('rect.vd-colp')).toHaveLength(1);
    expect(at.querySelectorAll('line.cl-media')).toHaveLength(1);
    expect(at.querySelector('polyline.cl-l-orc')).not.toBeNull();
    expect(within(at).getByText('R$ 2.934')).toBeInTheDocument();
    expect(within(at).getByText('2.327')).toBeInTheDocument();
    expect(within(at).getByText(/Outubro deve fechar com 2.184 pedidos/)).toBeInTheDocument();
  });

  it('Pedidos e ticket sem orçado, sem média, sem mês corrente e sem leitura', async () => {
    abrir(
      comCartao<CartaoClAtendTicket>('cl-atend-ticket', (c) => ({
        ...c,
        atendimentos: {
          ...c.atendimentos,
          meses: c.atendimentos.meses.map((m) => ({ rotulo: m.rotulo, valor: m.valor })),
          media: null,
          leitura: [],
        },
        ticket: { ...c.ticket, referencia: null, leitura: [] },
      })),
    );
    const at = await cartao(/^Pedidos e ticket médio/);
    expect(legenda(at)).toBe('');
    expect(at.querySelector('rect.cl-col-ate')).toBeNull();
    expect(at.querySelector('line.cl-media')).toBeNull();
    expect(at.querySelector('polyline.cl-l-orc')).toBeNull();
    expect(at.querySelector('.vd-leitura')).toBeNull();
  });

  it('Pedidos e ticket com o mês fechado: o mês da tela sem listrado e sem "Projeção"', async () => {
    abrir(
      comCartao<CartaoClAtendTicket>('cl-atend-ticket', (c) => ({
        ...c,
        // a API manda o mês fechado com `atual` e `ate` igual a `valor`
        atendimentos: {
          ...c.atendimentos,
          meses: c.atendimentos.meses.map((m) => (m.atual ? { ...m, ate: m.valor } : m)),
        },
      })),
    );
    const at = await cartao(/^Pedidos e ticket médio/);
    expect(legenda(at)).toBe('Outubro até hojeMédia de 12 mesesOrçado');
    expect(at.querySelectorAll('rect.cl-col-ate')).toHaveLength(1);
  });

  it('Curva ABC e Itens da curva sem custo na fonte: sem a margem, e "—" no item', async () => {
    const base = structuredClone(fixturesPainel.clientes);
    abrir({
      ...base,
      cartoes: base.cartoes.map((c) => {
        if (c.tipo === 'cl-abc') {
          const abc = c as unknown as CartaoClAbc;
          return {
            ...abc,
            classes: abc.classes.map((k) => ({ ...k, pctMargem: null })),
            linhas: abc.linhas.filter((l) => l.id !== 'margem'),
          };
        }
        if (c.tipo === 'cl-itens') {
          const it = c as unknown as CartaoClItens;
          return {
            ...it,
            curvas: it.curvas.map((cv) => ({
              ...cv,
              linhas: cv.linhas.map((l) => ({ ...l, margem: null })),
            })),
          };
        }
        return c;
      }) as PainelPayload['cartoes'],
    });
    const abc = await cartao(/^Curva ABC dos itens/);
    const margem = fixturesPainel.clientes.cartoes.find((c) => c.tipo === 'cl-abc') as unknown as CartaoClAbc;
    expect(abc.querySelectorAll('text.cl-ln-n')).toHaveLength(2);
    const quadro = within(abc).getByRole('button', { name: /: Curva A$/ });
    expect(quadro).not.toHaveTextContent(margem.rotulos.margem);

    const lista = await cartao(/^Itens da curva A/);
    const linha = within(lista).getAllByRole('row')[1]!;
    expect(linha.querySelector('.cl-tb-m')).toHaveTextContent('—');
  });

  it('Curva ABC: o peso de cada curva e os quadros, que trocam a curva da lista de baixo', async () => {
    const user = abrir();
    const abc = await cartao(/^Curva ABC dos itens/);
    expect(legenda(abc)).toBe('Curva ACurva BCurva CReceita acumulada');
    expect(within(abc).getByText('Quanto cada curva pesa')).toBeInTheDocument();
    expect(abc.querySelector('text.cl-corte-t')).toHaveTextContent('80%');
    expect(within(abc).getByText('10 primeiros: 52%')).toBeInTheDocument();
    // uma camada de barras por curva (as centenas de itens num caminho só)
    expect(abc.querySelectorAll('path.cl-item')).toHaveLength(3);
    // cada curva com a sua cor (cv0 a cv2) em barras, itens, quadros e legenda, sem os cinzas das faixas
    ['cv0', 'cv1', 'cv2'].forEach((cor, i) => {
      expect(abc.querySelectorAll(`rect.cl-seg.${cor}`)).toHaveLength(3);
      expect(abc.querySelectorAll(`path.cl-item.${cor}`)).toHaveLength(1);
      expect(abc.querySelectorAll('.cl-q-i')[i]).toHaveClass(cor);
      expect(abc.querySelectorAll('.vgx-mk.cl-tom-q')[i]).toHaveClass(cor);
    });
    expect(abc.querySelector('.k0, .k1, .k2, .k3')).toBeNull();

    expect(await cartao(/^Itens da curva A/)).toBeInTheDocument();
    await user.click(within(abc).getByRole('button', { name: 'Ver os 247 itens: Curva C' }));
    const lista = await cartao(/^Itens da curva C/);
    // a curva C vem do que menos vende, com o motivo do alerta embaixo do nome
    const primeira = within(lista).getAllByRole('row')[1]!;
    expect(primeira).toHaveTextContent('Filé de peito congelado');
    expect(primeira).toHaveClass('st-warn');
    expect(primeira).toHaveTextContent('sem venda há mais de 90 dias');
    expect(primeira).toHaveTextContent('sem venda');
    expect(within(lista).getByRole('button', { name: /Curva C · 247/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('Itens da curva: 10 linhas e o "Ver todos", que volta ao trocar de curva pela chave', async () => {
    const user = abrir();
    const lista = await cartao(/^Itens da curva A/);
    expect(within(lista).getAllByRole('row')).toHaveLength(11);
    await user.click(within(lista).getByRole('button', { name: 'Ver todos os 62 itens' }));
    expect(within(lista).getAllByRole('row')).toHaveLength(63);
    expect(within(lista).getByRole('button', { name: 'Mostrar só os 10 primeiros' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    // a variação vem com a seta e a cor do sinal
    const contrafile = within(lista)
      .getByRole('rowheader', { name: /Contrafilé/ })
      .closest('tr')!;
    expect(contrafile).toHaveTextContent('margem baixa: rever preço ou custo');
    expect(contrafile.querySelector('.t-crit')).toHaveTextContent('▼ −4,1%');

    await user.click(within(lista).getByRole('button', { name: /Curva B · 103/ }));
    const b = await cartao(/^Itens da curva B/);
    expect(within(b).getAllByRole('row')).toHaveLength(11);
    expect(within(b).getByText('Desenvolver')).toBeInTheDocument();
  });

  it('Itens da curva com uma curva só e poucas linhas: sem chave e sem "Ver todos"', async () => {
    abrir(
      comCartao<CartaoClItens>('cl-itens', (c) => ({
        ...c,
        curvas: [{ ...c.curvas[0]!, linhas: c.curvas[0]!.linhas.slice(0, 3), verTodos: null, leitura: [] }],
      })),
    );
    const lista = await cartao(/^Itens da curva A/);
    expect(within(lista).queryByRole('group')).toBeNull();
    expect(within(lista).getAllByRole('row')).toHaveLength(4);
    expect(within(lista).queryByRole('button', { name: /Ver todos/ })).toBeNull();
  });

  it('Curva ABC sem itens no Pareto: as barras do peso ficam e o gráfico de itens não quebra', async () => {
    abrir(
      comCartao<CartaoClAbc>('cl-abc', (c) => ({
        ...c,
        pareto: { nomes: [], receitas: [], acumulado: [], classes: [], cortes: [], destaque: null },
      })),
    );
    const abc = await cartao(/^Curva ABC dos itens/);
    expect(abc.querySelectorAll('rect.cl-seg').length).toBeGreaterThan(0);
    expect(abc.querySelector('path.cl-item')).toBeNull();
    expect(legenda(abc)).not.toContain('Receita acumulada');
  });

  /** O cartão com o status de cada dia, na ordem, e o texto do azul na legenda. */
  const comStatus = (status: DiaSemana['status'][], acima?: string | null) =>
    comCartao<CartaoClDiaSemana>('cl-dia-semana', (c) => ({
      ...c,
      dias: c.dias.map((d, i) => ({ ...d, status: status[i] ?? null })),
      legenda: { ...c.legenda, acima, caiu: 'Caiu' },
    }));

  it('Dia da semana no demo do back: todos abaixo dos 3 meses antes, só o amarelo na legenda', async () => {
    abrir();
    const ds = await cartao(/^Movimento por dia da semana/);
    expect(ds.querySelectorAll('rect.vd-col.st.warn')).toHaveLength(5);
    expect(legenda(ds)).toBe('Abaixo dos 3 meses antes3 meses antes');
  });

  it('Dia da semana: azul e amarelo pelo status, cada um na legenda, e sem cinza', async () => {
    abrir(comStatus(['saudavel', 'saudavel', 'saudavel', 'atencao', 'atencao'], 'Subiu ou ficou igual'));
    const ds = await cartao(/^Movimento por dia da semana/);
    expect(ds.querySelectorAll('rect.vd-col.st.ok')).toHaveLength(3);
    expect(ds.querySelectorAll('rect.vd-col.st.warn')).toHaveLength(2);
    expect(legenda(ds)).toBe('Subiu ou ficou igualCaiu3 meses antes');
    // só o dia em atenção fica com o nome forte
    expect(ds.querySelectorAll('text.cl-ds-e.forte')).toHaveLength(2);
    expect(within(ds).getByText('Ticket médio do dia')).toBeInTheDocument();
  });

  it('Dia da semana: a legenda só tem a cor que está em alguma barra', async () => {
    abrir(comStatus(['saudavel', 'saudavel', 'saudavel', 'saudavel', null], 'Subiu ou ficou igual'));
    const ds = await cartao(/^Movimento por dia da semana/);
    expect(ds.querySelector('rect.vd-col.st.warn')).toBeNull();
    expect(ds.querySelectorAll('rect.vd-col:not(.st)')).toHaveLength(1);
    expect(legenda(ds)).toBe('Subiu ou ficou igualÚltimos 3 meses3 meses antes');
  });

  it('Dia da semana sem `legenda.acima` (a API de antes): o azul fica sem item na legenda', async () => {
    abrir(comStatus(['saudavel', 'atencao', 'atencao', 'atencao', 'atencao']));
    const ds = await cartao(/^Movimento por dia da semana/);
    expect(ds.querySelectorAll('rect.vd-col.st.ok')).toHaveLength(1);
    expect(legenda(ds)).toBe('Caiu3 meses antes');
  });

  it('Dia da semana sem status em nenhum dia: tudo cinza', async () => {
    abrir(comStatus([], 'Subiu ou ficou igual'));
    const ds = await cartao(/^Movimento por dia da semana/);
    expect(ds.querySelector('rect.vd-col.st')).toBeNull();
    expect(legenda(ds)).toBe('Últimos 3 meses3 meses antes');
  });

  it('Faixas de ticket: as duas barras ligadas e um quadro por faixa', async () => {
    abrir();
    const fx = await cartao(/^Faturamento por faixa de ticket/);
    expect(legenda(fx)).toContain('faixas pelo ticket médio');
    expect(within(fx).getByText('6.975 pedidos')).toBeInTheDocument();
    expect(within(fx).getByText('R$ 20,8 mi')).toBeInTheDocument();
    expect(fx.querySelectorAll('g.cl-fq')).toHaveLength(4);
    // as faixas continuam em cinza, sem as cores das curvas
    expect(fx.querySelectorAll('rect.cl-seg.k0')).toHaveLength(2);
    expect(fx.querySelector('.cv0, .cv1, .cv2')).toBeNull();
    expect(within(fx).getAllByText('do faturamento')).toHaveLength(4);
  });

  it('Cesta: as duas linhas, com a média só onde vem', async () => {
    abrir(comCartao<CartaoClCesta>('cl-cesta', (c) => ({ ...c, itens: { ...c.itens, referencia: null } })));
    const ce = await cartao(/^Itens por pedido e valor por item/);
    expect(ce.querySelectorAll('polyline.vgx-l-real')).toHaveLength(2);
    expect(ce.querySelector('polyline.cl-media')).toBeNull();
    expect(legenda(ce)).toBe('Mês fechadoOutubro, até 12/10');
  });

  it('Cesta com valores perto um do outro: o eixo não repete rótulo e o fim da média não encosta no último valor', async () => {
    const valores = [1.79, 1.86, 1.81, 1.75, 1.82, 1.78, 1.82, 1.83, 1.78, 1.72, 1.79, 1.87, 1.79];
    abrir(
      comCartao<CartaoClCesta>('cl-cesta', (c) => ({
        ...c,
        itens: {
          ...c.itens,
          valores,
          casas: 1,
          referencia: { tipo: 'media', nome: 'Média', valores: valores.map(() => 1.8), rotulo: '1,8' },
        },
      })),
    );
    const ce = await cartao(/^Itens por pedido e valor por item/);
    const grafico = ce.querySelector('.cl-ln-ch')!;
    const eixo = [...grafico.querySelectorAll('g.vgx-grade text')].map((t) => t.textContent);
    expect(eixo.length).toBeGreaterThan(0);
    expect(new Set(eixo).size).toBe(eixo.length);
    // o último valor fica à direita do ponto (a linha chega descendo), e o rótulo da média sai de perto
    const hoje = Number(grafico.querySelector('text.vgx-t-hoje')!.getAttribute('y'));
    const fim = Number(grafico.querySelector('text.cl-fim-media')!.getAttribute('y'));
    const encosta = fim - 11 < hoje + 2 + 4 && hoje - 11 < fim + 20 + 4;
    expect(encosta).toBe(false);
  });
});
