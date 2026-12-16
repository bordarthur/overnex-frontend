import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { fixturesPainel } from '../../../api/mockClient';
import type { CartaoReceberPagar as Dados } from '../../../contracts/receberPagar';
import { CartaoReceberPagar } from './CartaoReceberPagar';

// Os cartões de Receber e pagar no padrão M3.8 (manual 5.16 a 5.20, 6.10 e 6.11), com a fixture do
// mockup M3.8.3. O front só formata e desenha: totais, percentuais, status e textos vêm da API.

const daFixture = <T extends Dados['tipo']>(tipo: T) =>
  fixturesPainel['receber-pagar'].cartoes.find((c) => c.tipo === tipo) as Extract<Dados, { tipo: T }>;

const desenhar = (cartao: Dados) => render(<CartaoReceberPagar cartao={cartao} />);

describe('Contas a receber e a pagar', () => {
  it('cada lado: barra do mais velho ao a vencer, um quadro por faixa e o vencido total sob os vencidos', () => {
    desenhar(daFixture('rp-lados'));
    const receber = screen.getByRole('region', { name: 'Contas a receber' });
    const pagar = screen.getByRole('region', { name: 'Contas a pagar' });

    // a barra: só os pedaços com valor, na ordem da API; o texto do a vencer dentro dele
    expect([...receber.querySelectorAll('.rp-seg')].map((s) => s.getAttribute('data-id'))).toEqual([
      'mais-90',
      '61-90',
      '31-60',
      '1-30',
      'compensacao',
      'a-vencer',
    ]);
    expect(receber.querySelector('.rp-seg.av')).toHaveTextContent('A vencer R$ 6,40 mi · 89,8%');
    // a pagar sem nada com mais de 90 dias: fora da barra, mas o quadro fica, apagado
    expect(pagar.querySelector('.rp-seg[data-id="mais-90"]')).toBeNull();
    expect(within(pagar).getByText('Mais de 90 dias').closest('.rp-qi')).toHaveClass('zero');
    expect(within(pagar).getByText('R$ 0')).toBeInTheDocument();

    // quadros: 5 no a receber (com o "Em compensação", azul) e 4 no a pagar; o a vencer não tem quadro
    expect(receber.querySelectorAll('.rp-qi')).toHaveLength(5);
    expect(pagar.querySelectorAll('.rp-qi')).toHaveLength(4);
    expect(within(receber).getByText('Em compensação').closest('.rp-qi')).toHaveClass('ok');
    expect(within(receber).getByText('R$ 320 mil').closest('.rp-qi')).toHaveClass('warn');
    // a chave do vencido total abraça só os quadros vencidos (o "em compensação" fica fora)
    expect((receber.querySelector('.rp-qt') as HTMLElement).style.getPropertyValue('--rp-nv')).toBe('4');
    const vencido = receber.querySelector('.rp-vt') as HTMLElement;
    expect(vencido).toHaveTextContent('Vencido total7,4% da carteira · 64 clientesR$ 528.000');

    // o alerta do a pagar, com o losango e a regra na dica
    const alerta = within(pagar).getByText('só 59% lançado');
    expect(alerta).toHaveAttribute('title', expect.stringMatching(/^Lançado para os próximos 30 dias/));
    expect(within(alerta).getByRole('img', { name: 'Atenção' })).toBeInTheDocument();
  });

  it('maiores saldos: sem "R$", a linha com vencido em vermelho claro e o traço onde não tem', () => {
    desenhar(daFixture('rp-lados'));
    const receber = screen.getByRole('region', { name: 'Contas a receber' });
    const atacadao = within(receber).getByRole('rowheader', { name: 'Atacadão Nordeste' }).closest('tr')!;
    expect(atacadao).toHaveClass('rp-venc');
    expect(within(atacadao).getByText('34 mil')).toHaveClass('rp-tb-v');
    expect(within(atacadao).getByText('4,0%')).toHaveClass('rp-pc');
    const gaucha = within(receber).getByRole('rowheader', { name: 'Churrascaria Gaúcha' }).closest('tr')!;
    expect(gaucha).not.toHaveClass('rp-venc');
    expect(within(gaucha).getByText('—')).toHaveClass('vd-neutro');
    expect(within(receber).getByText('tem vencido')).toBeInTheDocument();
    const pagar = screen.getByRole('region', { name: 'Contas a pagar' });
    expect(within(pagar).getAllByText('1,06 mi')).toHaveLength(2);
  });

  it('o título abre a caixa explicativa com a explicação da API; Esc fecha', async () => {
    const user = userEvent.setup();
    const c = daFixture('rp-lados');
    desenhar(c);
    await user.click(screen.getByRole('button', { name: c.titulo }));
    const caixa = screen.getByRole('region', { name: `Sobre ${c.titulo}` });
    expect(caixa).toHaveTextContent(c.explicacao!);
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('region', { name: `Sobre ${c.titulo}` })).toBeNull();
  });
});

describe('Inadimplência e idade dos vencidos', () => {
  it('safra: pílula na cor do status da API e o traço onde o mês não chegou na idade', () => {
    const c = daFixture('rp-safra');
    desenhar(c);
    const cartao = screen.getByRole('article', { name: c.titulo });
    const setembro = within(cartao).getByRole('rowheader', { name: 'set-26' }).closest('tr')!;
    expect(within(setembro).getByText('12,6%')).toHaveClass('rp-sf-c', 'crit');
    expect(within(setembro).getAllByText('—')).toHaveLength(3);
    expect(within(setembro).getAllByText('—')[0]).toHaveAttribute('title', 'Ainda não chegou nessa idade');
    const abril = within(cartao).getByRole('rowheader', { name: 'abr-26' }).closest('tr')!;
    expect(within(abril).getByText('9,8%')).toHaveClass('ok');
    // a legenda com os três quadradinhos, na ordem da API
    expect([...cartao.querySelectorAll('.vgx-leg > span')].map((s) => s.textContent)).toEqual([
      'Até a média',
      'Até 15% acima',
      'Mais de 15% acima',
    ]);
    expect(
      within(cartao).getByRole('rowheader', { name: 'Média de 12 meses' }).closest('tr'),
    ).toHaveTextContent('10,0%5,5%3,5%2,6%');
  });

  it('idade: as colunas empilhadas com o total da API em cima e a legenda na ordem das séries', () => {
    const c = daFixture('rp-idade');
    desenhar(c);
    const cartao = screen.getByRole('article', { name: c.titulo });
    const grafico = within(cartao).getByRole('img', {
      name: /^Idade dos vencidos mês a mês: out-25 R\$ 345 mil/,
    });
    expect(grafico.querySelectorAll('rect.rp-id-s')).toHaveLength(c.rotulos.length * c.series.length);
    // o total do último mês sempre aparece, como rótulo-destaque
    expect(grafico.querySelector('text.vd-v.forte')).toHaveTextContent('R$ 527 mil');
    expect([...cartao.querySelectorAll('.vgx-leg > span')].map((s) => s.textContent)).toEqual(
      c.series.map((s) => s.nome),
    );
  });
});

describe('Ciclo de caixa', () => {
  it('as réguas com os trechos de/até da API, o rótulo curto quando não cabe e a linha mês a mês', () => {
    const c = daFixture('rp-ciclo');
    desenhar(c);
    const cartao = screen.getByRole('article', { name: c.titulo });
    const hoje = within(cartao).getByRole('img', {
      name: /^Hoje, em dias: Trânsito → estoque → recebimento/,
    });
    expect(hoje.querySelector('text.rp-cc-t.preso')).toHaveTextContent('34 dias');
    // em 600 px, o trânsito (7 dias) não cabe o nome: fica só o número
    expect(hoje.querySelector('text.rp-cc-t.transito')).toHaveTextContent('7 d');
    // os dois fios do dinheiro preso: na ponta do pagamento e na do recebimento
    expect(hoje.querySelectorAll('.rp-cc-guia')).toHaveLength(2);
    expect(within(cartao).getByRole('img', { name: /^Dinheiro preso: out-25 17 dias/ })).toBeInTheDocument();
    expect(cartao).toHaveTextContent('O dinheiro fica preso 34 dias (7 + 20 + 31 − 24).');
  });

  it('sem a linha do dinheiro preso (o pagamento passa do recebimento), sem os fios', () => {
    const c = daFixture('rp-ciclo');
    desenhar({
      ...c,
      hoje: { ...c.hoje, linhas: c.hoje.linhas.filter((l) => !l.etapas.some((e) => e.tom === 'preso')) },
    });
    const cartao = screen.getByRole('article', { name: c.titulo });
    expect(cartao.querySelector('text.rp-cc-t.preso')).toBeNull();
    expect(cartao.querySelectorAll('.rp-cc-guia')).toHaveLength(0);
  });
});

describe('Módulo Distribuidora', () => {
  it('o separador com a pílula e a frase', () => {
    desenhar(daFixture('rp-modulo'));
    expect(screen.getByRole('separator', { name: 'Módulo Distribuidora' })).toHaveTextContent(
      /^Módulo DistribuidoraCliente a cliente/,
    );
  });

  it('quem cobrar: motivo com o losango, chance com o sinal (sem histórico, sem sinal) e "Ver todos"', async () => {
    const user = userEvent.setup();
    const c = daFixture('rp-cobrar');
    desenhar(c);
    const cartao = screen.getByRole('article', { name: c.titulo });
    expect(within(cartao).getAllByRole('row')).toHaveLength(1 + c.primeiras);
    const aurora = within(cartao).getByText('Mercantil Aurora').closest('tr')!;
    expect(aurora).toHaveClass('st-warn');
    expect(within(aurora).getByText('parou de comprar')).toHaveClass('rp-mot');
    expect(within(aurora).getByText('R$ 58.200')).toBeInTheDocument();
    expect(within(aurora).getByText('12 dias')).toBeInTheDocument();
    expect(within(aurora).getAllByRole('img', { name: 'Atenção' })).toHaveLength(2);

    const botao = within(cartao).getByRole('button', { name: 'Ver todos os 20' });
    expect(botao).toHaveAttribute('aria-expanded', 'false');
    await user.click(botao);
    expect(within(cartao).getAllByRole('row')).toHaveLength(1 + c.linhas.length);
    const saoJorge = within(cartao).getByText('Mercado São Jorge').closest('tr')!;
    expect(within(saoJorge).getByText('sem histórico')).toHaveClass('vd-neutro');
    expect(saoJorge.querySelector('.rp-chance')).toBeNull();
    await user.click(within(cartao).getByRole('button', { name: 'Ver só os maiores' }));
    expect(within(cartao).getAllByRole('row')).toHaveLength(1 + c.primeiras);
  });

  it('quem cobrar sem a coluna Vendedor: uma célula por coluna', () => {
    const c = daFixture('rp-cobrar');
    desenhar({ ...c, colunas: c.colunas.slice(0, 4) });
    const cartao = screen.getByRole('article', { name: c.titulo });
    const [cabecalho, primeira] = within(cartao).getAllByRole('row');
    expect(within(cabecalho!).getAllByRole('columnheader')).toHaveLength(4);
    expect(primeira!.children).toHaveLength(4);
    expect(cartao.querySelector('td.rp-vend')).toBeNull();
  });

  it('acima do limite: o excesso com "+R$" e a nota', () => {
    const c = daFixture('rp-limite');
    desenhar(c);
    const cartao = screen.getByRole('article', { name: c.titulo });
    expect(within(cartao).getByText('+R$ 82.000')).toHaveClass('rp-exc');
    expect(within(cartao).getByText(c.nota)).toHaveClass('rp-nota');
    // 5 clientes, abaixo das `primeiras` (10): sem o botão
    expect(within(cartao).queryByRole('button', { name: /^Ver (mais|todos)/ })).toBeNull();
  });

  it('acima do limite com mais clientes que as `primeiras`: só as primeiras e o botão para o resto', async () => {
    const c = daFixture('rp-limite');
    const linhas = [1, 2, 3].flatMap((k) => c.linhas.map((x) => ({ ...x, nome: `${x.nome} ${k}` })));
    desenhar({ ...c, linhas });
    const cartao = screen.getByRole('article', { name: c.titulo });
    const corpo = () => within(cartao).getAllByRole('row').length - 1;
    expect(corpo()).toBe(10);
    // sem os textos da API, os do manual: "Ver todos os N" e "Ver só os N primeiros"
    await userEvent.click(within(cartao).getByRole('button', { name: 'Ver todos os 15' }));
    expect(corpo()).toBe(15);
    await userEvent.click(within(cartao).getByRole('button', { name: 'Ver só os 10 primeiros' }));
    expect(corpo()).toBe(10);
  });
});
