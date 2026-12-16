import { cleanup, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ApiErro } from '../../api/client';
import { criarMockClient, fixtureVisaoGeral } from '../../api/mockClient';
import { fixtureSessao } from '../../test/fixtures/sessao';
import type { VisaoGeralPayload } from '../../contracts/visaoGeral';
import { financeiroSemSaldo } from '../../test/fixtures/financeiroSemSaldo';
import fixtureModulo from '../../test/fixtures/visao-geral-modulo.json';
import { renderizarApp } from '../../test/renderizar';

const secao = (nome: string) => screen.getByRole('region', { name: nome });
const contagemDa = (nome: string) => within(secao(nome)).getByTestId('contagem-status');
// quem abre caixa é um botão com o texto todo do cartão: procura pelo começo
const cartao = (dentro: HTMLElement, rotulo: string) =>
  within(dentro).getByRole('button', { name: new RegExp(`^${rotulo.replace(/[()]/g, '\\$&')}`) });

describe('Visão geral', () => {
  it('desenha as 6 seções da fixture, na ordem; Estoque e Compras com a etiqueta do módulo', async () => {
    renderizarApp('/demo/visao-geral');
    await screen.findByRole('heading', { level: 3, name: 'Vendas' });

    const titulos = screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent);
    expect(titulos).toEqual(['Vendas', 'Custos', 'Resultado', 'Financeiro', 'Estoque', 'Compras']);
    expect(screen.getAllByTestId('etiqueta-modulo').map((e) => e.textContent)).toEqual([
      'Módulo Distribuidora',
      'Módulo Distribuidora',
    ]);
    // sem velocímetros: os kpis e os indicadores são cartões do padrão M3.8
    expect(document.querySelector('.ftile')).toBeNull();
    expect(within(secao('Vendas')).getAllByText(/./, { selector: '.vgx-tile .vgx-t-l' })).toHaveLength(4);
    // Vendas: os indicadores numa linha de números
    expect(secao('Vendas').querySelectorAll('.vgx-linha .vgx-li')).toHaveLength(3);
    expect(
      within(secao('Financeiro'))
        .getAllByRole('heading', { level: 2 })
        .map((h) => h.textContent),
    ).toEqual(['Caixa nos próximos dias', 'Contas a pagar lançadas', 'Inadimplência corrente']);
    // topo compacto do padrão
    expect(document.querySelector('.tela-compacta')).not.toBeNull();
  });

  it('a faixa conta os kpis, os indicadores e os cartões, e abre o resumo da seção', async () => {
    const user = userEvent.setup();
    renderizarApp('/demo/visao-geral');
    await screen.findByRole('heading', { level: 3, name: 'Vendas' });

    expect(contagemDa('Vendas')).toHaveTextContent('4 atenção2 saudável');
    expect(contagemDa('Financeiro')).toHaveTextContent('3 atenção1 saudável');
    expect(contagemDa('Estoque')).toHaveTextContent('1 crítico3 atenção');

    const faixa = secao('Vendas').querySelector('.vg-band') as HTMLElement;
    await user.click(faixa);
    const caixa = screen.getByRole('region', { name: 'Sobre Vendas' });
    expect(caixa).toHaveTextContent('A meta escorrega por positivação');
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('region', { name: 'Sobre Vendas' })).toBeNull();
  });

  it('a chave Mês/Acumulado de cada indicador fica na caixa, e a faixa conta pela chave de cada um', async () => {
    const user = userEvent.setup();
    renderizarApp('/demo/visao-geral');
    const custos = await screen.findByRole('region', { name: 'Custos' });
    const bovinos = cartao(custos, 'CMV de bovinos');

    expect(within(bovinos).getByText('72,9%', { selector: '.vgx-t-v' })).toBeInTheDocument();
    expect(within(bovinos).getByRole('img', { name: /^Acelerador: 72,9%, crítico;/ })).toBeInTheDocument();
    expect(contagemDa('Custos')).toHaveTextContent('1 crítico6 atenção2 saudável');

    await user.click(bovinos);
    const caixa = screen.getByRole('region', { name: 'Sobre CMV de bovinos' });
    expect(caixa).toHaveTextContent('Da receita da linha, contra 70,0% orçado');
    expect(within(caixa).getByText('Parâmetro')).toBeInTheDocument();
    const chave = within(caixa).getByRole('group', { name: 'Período do cartão CMV de bovinos' });
    await user.click(within(chave).getByRole('button', { name: 'Acumulado' }));

    expect(within(chave).getByRole('button', { name: 'Acumulado' })).toHaveAttribute('aria-pressed', 'true');
    expect(
      within(cartao(custos, 'CMV de bovinos')).getByText('71,4%', { selector: '.vgx-t-v' }),
    ).toBeInTheDocument();
    // os outros cartões continuam no Mês
    expect(
      within(cartao(custos, 'CMV de aves')).getByText('66,0%', { selector: '.vgx-t-v' }),
    ).toBeInTheDocument();
    expect(contagemDa('Custos')).toHaveTextContent('7 atenção2 saudável');
    expect(within(contagemDa('Custos')).queryByText(/crítico/)).toBeNull();
  });

  it('mostra o desvio com a seta do sinal, ou o texto pronto que veio da API', async () => {
    renderizarApp('/demo/visao-geral');
    const vendas = await screen.findByRole('region', { name: 'Vendas' });
    const delta = cartao(vendas, 'Vendido até 12/10').querySelector('.vgx-t-d');
    expect(delta).toHaveTextContent('▼ −5%');
    expect(delta).toHaveClass('t-crit');
    expect(within(cartao(vendas, 'Pedidos por cliente')).getByText('na meta')).toHaveClass('t-ok');
  });

  it('"Ver todos" mostra as linhas de custo escondidas e volta', async () => {
    const user = userEvent.setup();
    renderizarApp('/demo/visao-geral');
    const custos = await screen.findByRole('region', { name: 'Custos' });
    const grade = () => custos.querySelectorAll('.vgx-grid')[1]!;
    expect(grade()).toHaveClass('n-4');
    expect(grade().querySelectorAll('.vgx-tile')).toHaveLength(4);

    const mais = within(custos).getByRole('button', { name: 'Ver também peixes e Outros (11 linhas)' });
    await user.click(mais);
    expect(grade().querySelectorAll('.vgx-tile')).toHaveLength(6);
    await user.click(within(custos).getByRole('button', { name: 'Esconder' }));
    expect(grade().querySelectorAll('.vgx-tile')).toHaveLength(4);
  });

  it('"Ver painel →" na caixa leva à tela do indicador', async () => {
    const user = userEvent.setup();
    renderizarApp('/demo/visao-geral');
    const vendas = await screen.findByRole('region', { name: 'Vendas' });
    await user.click(cartao(vendas, 'Ticket por pedido'));
    const caixa = screen.getByRole('region', { name: 'Sobre Ticket por pedido' });
    await user.click(await within(caixa).findByRole('link', { name: 'Ver painel →' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Vendas' })).toBeInTheDocument();
  });

  it('andamento: as três partes, a legenda só com o que está desenhado e o dia que abre na caixa', async () => {
    const user = userEvent.setup();
    renderizarApp('/demo/visao-geral');
    const vendas = await screen.findByRole('region', { name: 'Vendas' });
    const andamento = within(vendas).getByRole('article', { name: /^O mês até agora/ });

    expect(
      within(andamento)
        .getAllByRole('heading', { level: 4 })
        .map((h) => h.textContent),
    ).toEqual(['O mês até agora', 'Venda por dia útil', 'Vendas mês a mês']);
    expect(within(andamento).getByText('Bateu a meta')).toBeInTheDocument();
    expect(within(andamento).getByText('Abaixo')).toBeInTheDocument();
    // 7 dias vendidos (azul e laranja, pelo status da API) e 14 listrados
    expect(andamento.querySelectorAll('.vgx-b.ok')).toHaveLength(2);
    expect(andamento.querySelectorAll('.vgx-b.warn')).toHaveLength(5);
    expect(andamento.querySelectorAll('.vgx-b-fut')).toHaveLength(14);

    await user.click(within(andamento).getByRole('button', { name: 'Abrir o dia 01/10' }));
    const caixa = screen.getByRole('region', { name: 'Sobre Quinta, 01/10' });
    expect(within(caixa).getByRole('cell', { name: 'Picanha bovina' })).toBeInTheDocument();
    expect(within(caixa).getByText('R$ 298 mil')).toHaveClass('t-warn');

    // o título de um gráfico abre a explicação dele, no mesmo lugar (uma caixa por vez)
    await user.click(within(andamento).getByRole('heading', { level: 4, name: 'Vendas mês a mês' }));
    expect(screen.queryByRole('region', { name: 'Sobre Quinta, 01/10' })).toBeNull();
    expect(screen.getByRole('region', { name: 'Sobre Vendas mês a mês' })).toHaveTextContent(
      '9 dos 12 meses',
    );
  });

  it('contas a pagar lançadas: o número em tinta e um gráfico por grupo', async () => {
    renderizarApp('/demo/visao-geral');
    const financeiro = await screen.findByRole('region', { name: 'Financeiro' });
    const lancadas = within(financeiro).getByRole('article', { name: 'Contas a pagar lançadas' });

    expect(within(lancadas).getByText('59%')).toHaveClass('fx-big');
    expect(within(lancadas).getByRole('img', { name: 'Atenção' })).toBeInTheDocument();
    expect(
      within(lancadas)
        .getAllByRole('img')
        .flatMap((g) => (g.classList.contains('lg') ? [g.getAttribute('aria-label')?.split(':')[0]] : [])),
    ).toEqual(['Fornecedores', 'Custos fixos, despesas e impostos', 'Dívida', 'Capex']);
  });

  it('inadimplência: o a vencer fica só na barra; os quadros são do vencido', async () => {
    renderizarApp('/demo/visao-geral');
    const cartaoInad = await screen.findByRole('article', { name: 'Inadimplência corrente' });

    expect(within(cartaoInad).getByText('A vencer: R$ 6.602.000, 92,6% da carteira')).toBeInTheDocument();
    expect([...cartaoInad.querySelectorAll('.at2 b')].map((q) => q.textContent)).toEqual([
      'R$ 320.000',
      'R$ 98.000',
      'R$ 52.000',
      'R$ 58.000',
    ]);
  });

  it('Financeiro sem fonte de saldo (como a API manda para a PJ): sem saldo e um grupo', async () => {
    renderizarApp('/demo/visao-geral', financeiroSemSaldo(fixtureVisaoGeral));
    const financeiro = await screen.findByRole('region', { name: 'Financeiro' });

    expect(within(financeiro).queryByText('Saldo em conta hoje')).toBeNull();
    const caixa = within(financeiro).getByRole('article', { name: 'Caixa nos próximos dias' });
    expect(caixa.querySelector('.vgx-jn-b.base')).toBeNull();
    expect(caixa.querySelector('.vgx-jn-min')).toBeNull();
    const lancadas = within(financeiro).getByRole('article', { name: 'Contas a pagar lançadas' });
    expect(lancadas.querySelectorAll('.lg')).toHaveLength(1);
  });

  it('Estoque e Compras: real × ideal, saúde em cinza, compras contra a mediana e a sugestão', async () => {
    renderizarApp('/demo/visao-geral');
    const estoque = await screen.findByRole('region', { name: 'Estoque' });
    const par = within(estoque).getByRole('article', { name: 'Estoque real × ideal e saúde do estoque' });

    // desvio, texto e status vêm da API
    const real = within(par).getByRole('img', {
      name: /^Bovinos: R\$ 1,85 mi, ideal R\$ 1,10 mi, \+68% acima/,
    });
    // duas cores só (11/12/2026): fora da faixa em laranja, nada em vermelho
    expect(real.querySelector('.vgx-ri-b.warn')).not.toBeNull();
    expect(par.querySelector('.vgx-ri-b.crit')).toBeNull();
    // a legenda mostra só o que vier e estiver desenhado: sem o "Muito acima", que a API não manda mais
    expect(within(par).queryByText('Muito acima')).toBeNull();
    expect(within(par).getByText('Fora do ideal')).toBeInTheDocument();
    expect(within(par).queryByText('No ideal')).toBeNull(); // nenhuma seção no ideal
    // saúde, nos dois grupos do Power BI da PJ: o percentual pronto só onde cabe (10% ou mais), sem cor de status
    // só a barra por produtos (15/12/2026): na de valor, um item caro (o bovino) tomava a barra inteira
    expect(within(par).queryByRole('img', { name: /^Em valor:/ })).toBeNull();
    const produtos = within(par).getByRole('img', { name: /^Em produtos:/ });
    expect([...produtos.querySelectorAll('em')].map((e) => e.textContent)).toEqual(['85%', '15%']);
    expect(produtos.querySelector('.ok, .warn, .crit')).toBeNull();

    const compras = within(secao('Compras')).getByRole('article', {
      name: 'Compras em 6 meses e sugestão de compra',
    });
    expect(within(compras).getByText('Acima da mediana')).toBeInTheDocument();
    expect(compras.querySelectorAll('.vgx-cm-b.acima')).toHaveLength(3);
    expect(within(compras).getByText('zerado')).toBeInTheDocument();
    expect(within(compras).getByText('Frango inteiro congelado').closest('li')).toHaveClass('crit');
  });

  it('inadimplência: toda faixa marcada "só na barra" fica fora dos quadros', async () => {
    const secoes = fixtureVisaoGeral.secoes.map((s) => ({
      ...s,
      cartoes: s.cartoes.map((c) => {
        if (c.tipo !== 'inadimplencia') return c;
        const [aVencer, ...vencido] = c.carteira;
        const compensacao = {
          rotulo: 'Em compensação',
          valor: { valor: 1980000, unidade: 'brl' as const },
          percentual: 12.5,
          status: 'saudavel' as const,
          soNaBarra: true,
        };
        return { ...c, carteira: [aVencer!, compensacao, ...vencido] };
      }),
    }));
    renderizarApp('/demo/visao-geral', { ...fixtureVisaoGeral, secoes });
    const cartao = await screen.findByRole('article', { name: 'Inadimplência corrente' });

    expect(cartao.querySelectorAll('.inad-bar > span')).toHaveLength(6);
    expect(within(cartao).getByText('Em compensação: R$ 1,98 mi, 12,5% da carteira')).toBeInTheDocument();
    expect([...cartao.querySelectorAll('.at2 span')].map((q) => q.textContent)).toEqual([
      '1 a 30 dias',
      '31 a 60 dias',
      '61 a 90 dias',
      'Mais de 90 dias',
    ]);
  });

  it('linhas de custo: a escolha grava na API e a Custos volta com as linhas escolhidas', async () => {
    const user = userEvent.setup();
    const api = criarMockClient({ atrasoMs: 0 });
    const salvar = vi.spyOn(api, 'salvarPreferenciaVisaoGeral');
    renderizarApp('/demo/visao-geral', undefined, api);
    const custos = await screen.findByRole('region', { name: 'Custos' });
    const linhas = within(custos).getByRole('group', { name: 'Linhas de custo' });
    expect(within(linhas).getByRole('button', { name: 'Automático (80%)' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    await user.click(within(linhas).getByRole('button', { name: '3' }));

    expect(salvar).toHaveBeenCalledWith('demo', 'linhas-custo', '3', { unidades: undefined });
    // 3 linhas e o "Outros": cabem nas 4 primeiras, sem o botão
    expect(await within(custos).findByRole('button', { name: /^Outros \(13 linhas\)/ })).toBeInTheDocument();
    expect(custos.querySelectorAll('.vgx-grid')[1]!.querySelectorAll('.vgx-tile')).toHaveLength(4);
    expect(within(custos).queryByRole('button', { name: /^Ver também/ })).toBeNull();
    expect(within(linhas).getByRole('button', { name: '3' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('linhas de custo: se a gravação falha, avisa e a escolha volta para a salva', async () => {
    const user = userEvent.setup();
    const api = criarMockClient({ atrasoMs: 0 });
    vi.spyOn(api, 'salvarPreferenciaVisaoGeral').mockRejectedValue(new Error('falhou'));
    renderizarApp('/demo/visao-geral', undefined, api);
    const linhas = await screen.findByRole('group', { name: 'Linhas de custo' });

    await user.click(within(linhas).getByRole('button', { name: '2' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível salvar a escolha.');
    expect(within(linhas).getByRole('button', { name: 'Automático (80%)' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('linhas de custo: a recusa da API (403) mostra o texto dela e volta a escolha', async () => {
    const user = userEvent.setup();
    const api = criarMockClient({ atrasoMs: 0 });
    vi.spyOn(api, 'salvarPreferenciaVisaoGeral').mockRejectedValue(
      new ApiErro(403, 'Você não pode mudar esta escolha.'),
    );
    renderizarApp('/demo/visao-geral', undefined, api);
    const linhas = await screen.findByRole('group', { name: 'Linhas de custo' });

    await user.click(within(linhas).getByRole('button', { name: '4' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Você não pode mudar esta escolha.');
    expect(within(linhas).getByRole('button', { name: '4' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('linhas de custo: o papel "leitor" vê a escolha, mas não muda', async () => {
    const api = criarMockClient({ atrasoMs: 0, sessao: { ...fixtureSessao, papel: 'leitor' } });
    renderizarApp('/demo/visao-geral', undefined, api);
    const linhas = await screen.findByRole('group', { name: 'Linhas de custo' });
    // a sessão chega junto com a Visão geral; espera o seletor travar
    await waitFor(() => expect(within(linhas).getByRole('button', { name: '3' })).toBeDisabled());
    expect(screen.getByText('Seu perfil não pode mudar esta escolha.')).toBeInTheDocument();
  });

  it('mostra a etiqueta quando a seção vem com módulo; o contexto do contrato 1.0 vira a linha curta', async () => {
    renderizarApp('/demo/visao-geral', fixtureModulo as unknown as VisaoGeralPayload);
    const etiqueta = await screen.findByTestId('etiqueta-modulo');
    expect(etiqueta).toHaveTextContent('Módulo Distribuidora');
    expect(screen.getByRole('heading', { level: 3, name: 'Seção de teste' })).toBeInTheDocument();
    expect(screen.getByText('contexto')).toBeInTheDocument();
  });

  it('a grade dos indicadores acompanha a quantidade, ou as colunas que vieram', async () => {
    renderizarApp('/demo/visao-geral', fixtureModulo as unknown as VisaoGeralPayload);
    const unico = await screen.findByRole('button', { name: /^Indicador de teste/ });
    expect(unico.closest('.vgx-grid')).toHaveClass('n-1');

    cleanup();
    renderizarApp('/demo/visao-geral');
    const resultado = await screen.findByRole('region', { name: 'Resultado' });
    expect(cartao(resultado, 'Margem EBITDA').closest('.vgx-grid')).toHaveClass('n-3');
    // a seção alta (graficoAlto) e as colunas pedidas (Custos: 4)
    expect(resultado).toHaveClass('vgx-alto');
    expect(cartao(secao('Custos'), 'CMV de bovinos').closest('.vgx-grid')).toHaveClass('n-4');
  });

  it('avisa quando não há acesso ao cliente', async () => {
    renderizarApp('/demo/visao-geral', undefined, criarMockClient({ atrasoMs: 0, cenario: 'sem-permissao' }));
    expect(
      await screen.findByText('Você não tem acesso a esta tela. Fale com o gestor do seu painel.'),
    ).toBeInTheDocument();
  });

  it('avisa quando não há dados', async () => {
    renderizarApp('/demo/visao-geral', undefined, criarMockClient({ atrasoMs: 0, cenario: 'vazio' }));
    expect(await screen.findByText('Ainda não há dados para este período.')).toBeInTheDocument();
    // Antes da primeira carga, dadosAte e atualizadoEm vêm null: nada de data inventada.
    expect(screen.queryByText(/Dados até/)).toBeNull();
    expect(screen.getByText(/Ainda não houve carga\./)).toBeInTheDocument();
  });

  it('período e empresa vêm da sessão e vão na consulta da Visão geral', async () => {
    const user = userEvent.setup();
    const api = criarMockClient({ atrasoMs: 0 });
    // a unidade pelo chip "Unidade": a sessão da API antiga, sem a bandeja "Negócios"
    const sessao = api.obterSessao.bind(api);
    vi.spyOn(api, 'obterSessao').mockImplementation(async (...args) => ({
      ...(await sessao(...args)),
      negocios: null,
    }));
    const consultar = vi.spyOn(api, 'obterVisaoGeral');
    renderizarApp('/demo/visao-geral', undefined, api);
    await screen.findByRole('heading', { level: 3, name: 'Vendas' });

    // sem filtro, a consulta não leva mês nem empresa: a API usa o mais recente
    expect(consultar).toHaveBeenCalledWith('demo', {}, expect.anything());

    const periodo = await screen.findByRole('button', { name: /Período/ });
    expect(periodo).toHaveTextContent('Outubro de 2026');
    await user.click(periodo);
    // o calendário de meses: só os meses com dados são clicáveis, na ordem da grade
    const meses = within(screen.getByRole('menu', { name: 'Período' })).getAllByRole('menuitemradio');
    expect(meses.map((m) => [m.textContent, m.getAttribute('aria-label')])).toEqual([
      ['Ago', 'Agosto de 2026'],
      ['Set', 'Setembro de 2026'],
      ['Out', 'Outubro de 2026'],
    ]);
    await user.click(meses[1]!);
    // o mês vai como AAAA-MM (setembro já foi adiantado; ver adiantar.test.tsx)
    await waitFor(() =>
      expect(consultar).toHaveBeenCalledWith('demo', { mes: '2026-09' }, expect.anything()),
    );

    await user.click(screen.getByRole('button', { name: /Unidade/ }));
    await user.click(screen.getByRole('menuitemradio', { name: 'Filial Maracanaú' }));
    // (depois dela sai o mês anterior adiantado, com a mesma unidade)
    expect(consultar).toHaveBeenCalledWith(
      'demo',
      { mes: '2026-09', unidades: '0e000000-0000-4000-8000-000000000002' },
      expect.anything(),
    );

    // de volta ao padrão: a consulta sem filtro já está no cache
    const antes = consultar.mock.calls.length;
    await user.click(screen.getByRole('button', { name: 'Limpar filtros' }));
    expect(await screen.findByRole('button', { name: /Período/ })).toHaveTextContent('Outubro de 2026');
    expect(consultar.mock.calls.slice(antes)).not.toContainEqual(['demo', {}, expect.anything()]);
  });

  it('o chip de filtro abre um menu navegável por teclado e só troca o rótulo', async () => {
    const user = userEvent.setup();
    renderizarApp('/demo/visao-geral');
    await screen.findByRole('heading', { level: 3, name: 'Vendas' });

    const chip = screen.getByRole('button', { name: /Comparar com/ });
    await user.click(chip);
    const menu = screen.getByRole('menu', { name: 'Comparar com' });
    expect(within(menu).getByRole('menuitemradio', { name: 'Orçado' })).toHaveFocus();

    await user.keyboard('{ArrowDown}');
    expect(within(menu).getByRole('menuitemradio', { name: 'Mês anterior' })).toHaveFocus();
    await user.keyboard('{Enter}');

    expect(screen.queryByRole('menu')).toBeNull();
    expect(chip).toHaveFocus();
    expect(chip).toHaveTextContent('Mês anterior');
    expect(screen.getByRole('button', { name: 'Limpar filtros' })).toBeInTheDocument();
  });
});
