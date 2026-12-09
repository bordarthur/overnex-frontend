import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import type { CaixaProximosDias, ItemVgx } from '../../contracts/padrao';
import { CaixasExplicativas } from './CaixasExplicativas';
import { CartaoGrande } from './CartaoGrande';
import { CascataCaixa } from './CascataCaixa';
import { GradeVgx } from './GradeVgx';
import { LinhaDeNumeros } from './LinhaDeNumeros';
import { Sinal } from './Sinal';

const tendencia = {
  rotulos: ['mai-26', 'jun-26', 'jul-26', 'ago-26', 'set-26', 'out-26'],
  real: [6750000, 6660000, 7110000, 6690000, 6950000, 6540000],
  referencia: [6680000, 6800000, 6900000, 6900000, 7020000, 6900000],
  unidade: 'brl' as const,
  casas: 2,
};

const cartoes: ItemVgx[] = [
  {
    padrao: 'vgx',
    rotulo: 'Projeção do mês',
    valor: { valor: 6540000, unidade: 'brl', compacto: false },
    curto: 'meta R$ 6,90 mi',
    delta: '−5%',
    deltaRuim: true,
    status: 'atencao',
    explicacao: 'Onde o mês termina no ritmo atual.',
    regra: 'Contra a meta: atenção de 2% a 10% pior.',
    tendencia,
  },
  {
    padrao: 'vgx',
    rotulo: 'Meta do mês',
    valor: { valor: 6900000, unidade: 'brl', compacto: false },
    curto: '31,6% feito',
    explicacao: 'A meta de vendas de outubro.',
  },
];

const apoios: ItemVgx[] = [
  {
    padrao: 'vgx',
    rotulo: 'Ticket por pedido',
    valor: { valor: 2995, unidade: 'brl', compacto: false },
    delta: '+2,1%',
    deltaRuim: false,
    curto: 'meta R$ 2.934',
    status: 'saudavel',
    explicacao: 'Valor médio de cada pedido.',
  },
];

describe('Sinal', () => {
  it('a forma diz o status: bola, losango e quadrado, com o nome para o leitor de tela', () => {
    const { container } = render(
      <>
        <Sinal status="saudavel" />
        <Sinal status="atencao" />
        <Sinal status="critico" tamanho="texto" />
      </>,
    );
    const [ok, warn, crit] = screen.getAllByRole('img');
    expect(ok).toHaveAccessibleName('Saudável');
    expect(ok).toHaveClass('vgx-t-st', 't-ok');
    expect(ok!.querySelector('circle')).not.toBeNull();
    // o losango substituiu o triângulo
    expect(warn).toHaveClass('t-warn');
    expect(warn!.querySelector('path')).toHaveAttribute('d', 'M5 .2L9.8 5 5 9.8 .2 5z');
    expect(crit).toHaveClass('t-crit', 'texto');
    expect(crit!.querySelector('rect')).not.toBeNull();
    expect(container.querySelectorAll('svg')).toHaveLength(3);
  });
});

describe('cartões pequenos e caixa explicativa', () => {
  it('o cartão mostra o número, o desvio e a referência; o filete e o sinal vêm do status', () => {
    render(<GradeVgx itens={cartoes} />);
    const projecao = screen.getByRole('button', { name: /Projeção do mês/ });
    expect(projecao).toHaveClass('vgx-tile', 'st-warn');
    expect(within(projecao).getByText('R$ 6.540.000')).toBeInTheDocument();
    expect(within(projecao).getByText('−5%')).toHaveClass('vgx-t-d', 't-crit');
    expect(within(projecao).getByText('▼')).toBeInTheDocument();
    expect(within(projecao).getByRole('img', { name: 'Atenção' })).toBeInTheDocument();
    // sem status: neutro, sem sinal
    const meta = screen.getByRole('button', { name: /Meta do mês/ });
    expect(meta).toHaveClass('st-neu');
    expect(within(meta).queryByRole('img')).toBeNull();
  });

  it('clicar abre a caixa com a explicação, o gráfico ampliado e a regra; só uma aberta por vez', async () => {
    const user = userEvent.setup();
    render(
      <CaixasExplicativas>
        <GradeVgx itens={cartoes} />
        <LinhaDeNumeros grupos={[{ itens: apoios }]} />
      </CaixasExplicativas>,
    );
    const projecao = screen.getByRole('button', { name: /Projeção do mês/ });
    await user.click(projecao);
    const caixa = screen.getByRole('region', { name: 'Sobre Projeção do mês' });
    expect(projecao).toHaveAttribute('aria-expanded', 'true');
    expect(projecao).toHaveClass('vgx-on');
    expect(within(caixa).getByText('Onde o mês termina no ritmo atual.')).toBeInTheDocument();
    expect(within(caixa).getByText('Últimos 6 meses · passe o mouse nos pontos')).toBeInTheDocument();
    expect(within(caixa).getByText('Como o status é dado:')).toBeInTheDocument();

    // outro cartão da mesma grade: troca a caixa
    await user.click(screen.getByRole('button', { name: /Meta do mês/ }));
    expect(screen.queryByRole('region', { name: 'Sobre Projeção do mês' })).toBeNull();
    expect(screen.getByRole('region', { name: 'Sobre Meta do mês' })).toBeInTheDocument();

    // um número da linha, em outro lugar da tela: a do cartão fecha
    await user.click(screen.getByRole('button', { name: /Ticket por pedido/ }));
    expect(screen.queryByRole('region', { name: 'Sobre Meta do mês' })).toBeNull();
    expect(screen.getAllByRole('region')).toHaveLength(1);
    expect(screen.getByRole('region', { name: 'Sobre Ticket por pedido' })).toBeInTheDocument();

    // clicar de novo no mesmo fecha
    await user.click(screen.getByRole('button', { name: /Ticket por pedido/ }));
    expect(screen.queryByRole('region')).toBeNull();
  });

  it('Esc fecha e devolve o foco a quem abriu; × também', async () => {
    const user = userEvent.setup();
    render(<GradeVgx itens={cartoes} />);
    const projecao = screen.getByRole('button', { name: /Projeção do mês/ });
    projecao.focus();
    await user.keyboard('{Enter}');
    expect(screen.getByRole('region', { name: 'Sobre Projeção do mês' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Fechar' }));
    expect(screen.queryByRole('region')).toBeNull();
    expect(projecao).toHaveFocus();

    await user.keyboard(' ');
    expect(screen.getByRole('region', { name: 'Sobre Projeção do mês' })).toBeInTheDocument();
    // o foco sai para o corpo; o Esc devolve
    (document.activeElement as HTMLElement).blur();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('region')).toBeNull();
    expect(projecao).toHaveFocus();
    expect(projecao).toHaveAttribute('aria-expanded', 'false');
  });

  it('sem texto de explicação, o cartão e o número não abrem a caixa (nem com regra e "Ver painel")', async () => {
    const user = userEvent.setup();
    const semTexto: ItemVgx = {
      padrao: 'vgx',
      rotulo: 'Margem bruta',
      valor: { valor: 31.2, unidade: 'pct', casas: 1 },
      curto: 'média de 12 meses 30,8%',
      status: 'saudavel',
      regra: 'Contra a média.',
      telaDestino: 'vendas',
      tendencia,
    };
    render(
      <>
        <GradeVgx itens={[cartoes[0]!, semTexto]} />
        <LinhaDeNumeros grupos={[{ itens: [{ ...semTexto, rotulo: 'Pedidos' }] }]} />
      </>,
    );
    expect(screen.getByRole('button', { name: /Projeção do mês/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Margem bruta/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /Pedidos/ })).toBeNull();
    const margem = screen.getByText('Margem bruta').closest('.vgx-tile')!;
    expect(margem).not.toHaveClass('vgx-click');
    await user.click(margem);
    await user.click(screen.getByText('Pedidos'));
    expect(screen.queryByRole('region')).toBeNull();
  });
});

describe('cartão grande', () => {
  it('o título abre a caixa logo abaixo do cabeçalho; o "i" e a chave não abrem', async () => {
    const user = userEvent.setup();
    render(
      <CartaoGrande
        titulo="Ritmo por dia útil"
        explicacaoSimples="Pense numa corrida até a meta."
        textosDaCaixa={['Cada barra é um dia útil.']}
        regra="Azul bateu a meta do dia."
        status="atencao"
        controle={<button type="button">Valor</button>}
      >
        <p>gráfico</p>
      </CartaoGrande>,
    );
    const cartao = screen.getByRole('article', { name: 'Ritmo por dia útil' });
    expect(cartao).toHaveClass('vd-card', 'vd-st');
    expect(within(cartao).getByRole('heading', { level: 2, name: 'Ritmo por dia útil' })).toBeInTheDocument();
    expect(within(cartao).getByRole('img', { name: 'Atenção' })).toBeInTheDocument();

    await user.click(within(cartao).getByRole('button', { name: 'Valor' }));
    await user.click(within(cartao).getByRole('button', { name: 'O que é o gráfico Ritmo por dia útil' }));
    expect(screen.queryByRole('region', { name: 'Sobre Ritmo por dia útil' })).toBeNull();

    const titulo = within(cartao).getByRole('button', { name: 'Ritmo por dia útil' });
    titulo.focus();
    await user.keyboard('{Enter}');
    const caixa = screen.getByRole('region', { name: 'Sobre Ritmo por dia útil' });
    expect(within(caixa).getByText('Cada barra é um dia útil.')).toBeInTheDocument();
    expect(titulo).toHaveAttribute('aria-expanded', 'true');
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('region')).toBeNull();
    expect(titulo).toHaveFocus();
  });

  it('sem texto de explicação, o título não abre a caixa', async () => {
    const user = userEvent.setup();
    render(
      <CartaoGrande titulo="Quem cobrar hoje" textosDaCaixa={[null, '  ']} regra="Pela chance.">
        <p>tabela</p>
      </CartaoGrande>,
    );
    const cartao = screen.getByRole('article', { name: 'Quem cobrar hoje' });
    expect(within(cartao).queryByRole('button', { name: 'Quem cobrar hoje' })).toBeNull();
    await user.click(within(cartao).getByRole('heading', { level: 2, name: 'Quem cobrar hoje' }));
    expect(screen.queryByRole('region')).toBeNull();
  });
});

describe('cascata do caixa nos próximos dias', () => {
  const valor = (v: number) => ({ valor: v, unidade: 'brl' as const });
  const janela = (titulo: string, ate: string, lancado: number, projecao: number) => ({
    titulo,
    ate,
    receber: valor(1230000),
    pagar: valor(530000),
    falta: valor(892000),
    novas: valor(193000),
    fim: {
      lancado: {
        valor: { ...valor(lancado), compacto: false },
        status: 'saudavel' as const,
        texto: 'caixa no fim',
      },
      projecao: {
        valor: { ...valor(projecao), compacto: false },
        status: 'critico' as const,
        texto: 'caixa no fim',
      },
    },
  });
  const cartao: CaixaProximosDias = {
    id: 'caixa',
    titulo: 'Caixa nos próximos dias',
    subtitulo: 'O saldo de hoje, mais o que entra, menos o que sai',
    explicacaoSimples: 'Pense no caixa como um cofrinho.',
    status: 'saudavel',
    modos: [
      { id: 'lancado', rotulo: 'Só o lançado', comFalta: false, comNovas: false, status: 'saudavel' },
      { id: 'projecao', rotulo: 'Com a projeção', comFalta: true, comNovas: true, status: 'critico' },
    ],
    legenda: {
      saldo: 'Saldo hoje',
      receber: 'A receber',
      novas: 'Vendas novas',
      pagar: 'A pagar',
      falta: 'Contas a lançar',
    },
    saldo: { valor: 1420000, unidade: 'brl', compacto: false },
    minimo: { valor: 500000, rotulo: 'caixa mínimo R$ 500 mil' },
    janelas: [
      janela('7 dias', 'até 19/10', 2120000, 1421000),
      janela('30 dias', 'até 11/11', 3020000, 1350000),
    ],
    janelaPadrao: 1,
  };

  it('abre na janela padrão; a chave troca a janela e o modo, e o sinal segue o fim escolhido', async () => {
    const user = userEvent.setup();
    render(<CascataCaixa cartao={cartao} largura={12} />);
    const artigo = screen.getByRole('article', { name: 'Caixa nos próximos dias' });
    expect(artigo).toHaveClass('s12', 'vgx-jn');
    const fim = artigo.querySelector('.vgx-jn-fim') as HTMLElement;
    expect(fim).toHaveTextContent('Caixa até 11/11R$ 3.020.000Só o lançado');
    // os degraus da cascata, com o nome embaixo
    expect(
      within(artigo).getByRole('img', {
        name: 'Saldo hoje: R$ 1,42 mi; A receber: R$ 1,23 mi; A pagar: menos R$ 530 mil; caixa no fim (até 11/11): R$ 3,02 mi',
      }),
    ).toBeInTheDocument();
    expect(within(artigo).getByText('R$ 3.020.000')).toBeInTheDocument();
    expect(within(artigo).getByRole('img', { name: 'Saudável' })).toBeInTheDocument();

    await user.click(within(artigo).getByRole('button', { name: '7 dias' }));
    expect(within(artigo).getByText('R$ 2.120.000')).toBeInTheDocument();

    await user.click(within(artigo).getByRole('button', { name: 'Com a projeção' }));
    expect(within(artigo).getByText('R$ 1.421.000')).toBeInTheDocument();
    expect(within(artigo).getByRole('img', { name: 'Crítico' })).toBeInTheDocument();
    // trocar a chave não abre a caixa
    expect(screen.queryByRole('region')).toBeNull();

    await user.click(within(artigo).getByRole('button', { name: 'Caixa nos próximos dias' }));
    expect(
      within(screen.getByRole('region', { name: 'Sobre Caixa nos próximos dias' })).getByText(
        'O saldo de hoje, mais o que entra, menos o que sai',
      ),
    ).toBeInTheDocument();
  });
});
