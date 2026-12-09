import type { TelaPainel } from '../../contracts/painel';

/**
 * Rótulos de tela (título e pergunta do cabeçalho), como nos mockups Total M2.0.1, M2.1.1 e M3.1.0. `comparar`:
 * a tela aceita o chip global "Comparar com" na consulta; `semComparar`: a tela não mostra esse chip;
 * `semPeriodo`: nem o "Período" (o retrato do dia, como o Estoque), e o mês não vai na consulta;
 * `avisoNoFim`: o aviso da API fica embaixo dos cartões, não em cima (o Fluxo de caixa do mockup M3.9.2).
 */
export const TELAS_PAINEL: Record<
  TelaPainel,
  {
    titulo: string;
    pergunta: string;
    comparar?: boolean;
    semComparar?: boolean;
    semPeriodo?: boolean;
    avisoNoFim?: boolean;
  }
> = {
  vendas: {
    titulo: 'Vendas',
    pergunta: 'Vou bater a meta do mês? O que puxa para cima e o que puxa para baixo?',
  },
  'equipe-comercial': {
    titulo: 'Equipe comercial',
    pergunta: 'Quem está entregando, quem precisa de apoio e os novos estão evoluindo?',
  },
  clientes: {
    titulo: 'Clientes e atendimentos',
    pergunta: 'Quantos atendimentos, de quanto, em que dias e o que eles compram?',
  },
  // Mockup M3.2.0 (Módulo Distribuidora): a carteira cliente a cliente.
  carteira: {
    titulo: 'Carteira de clientes',
    pergunta: 'Quem são os clientes, quais proteger, quem parou de comprar e para onde a carteira vai?',
  },
  resultado: {
    titulo: 'Resultado',
    pergunta: 'Quanto sobra de cada real vendido e por que o resultado desviou?',
    comparar: true,
  },
  'receber-pagar': {
    titulo: 'Receber e pagar',
    pergunta: 'O que entra e o que sai nos próximos dias, quem cobrar e o que vence?',
  },
  // O "Caixa" do mockup: a projeção de 60 dias e, embaixo, o realizado (DFC).
  'fluxo-caixa': {
    titulo: 'Fluxo de caixa',
    pergunta: 'Quanto caixa vou ter nos próximos 60 dias e quanto a operação gerou?',
    semComparar: true,
    avisoNoFim: true,
  },
  pessoas: {
    titulo: 'Pessoas',
    pergunta: 'Quantas pessoas, quanto custam e quanto cada uma gera de receita?',
  },
  // Mockup M3.1.0. O retrato do estoque de hoje: sem mês e sem comparação.
  estoque: {
    titulo: 'Estoque',
    pergunta:
      'Tenho o estoque certo? Onde o dinheiro está parado, o que falta e qual a qualidade do estoque?',
    semComparar: true,
    semPeriodo: true,
  },
  // Mockup M3.2.0 (Módulo Distribuidora). O retrato de hoje, como o Estoque: sem mês e sem comparação.
  compras: {
    titulo: 'Compras',
    pergunta: 'O que comprar, de quem e quanto, sem estourar o caixa?',
    semComparar: true,
    semPeriodo: true,
  },
  // Também sem mês: vai do mesmo mês de um ano antes até o mês da carga.
  'compra-preco': {
    titulo: 'Compra × preço',
    pergunta: 'Meu preço acompanha o custo, e com qual fornecedor negociar?',
    semComparar: true,
    semPeriodo: true,
  },
  // Mockup M3.2.0 (Módulo Distribuidora). As comparações são fixas (média de 3 meses, histórico) e não
  // tem mês: os 30 dias até a carga e o último mês fechado dos custos (o `aviso` da API diz os dois).
  logistica: {
    titulo: 'Logística',
    pergunta: 'As entregas saem no prazo, cheias e sem volta? Quanto custa entregar?',
    semComparar: true,
    semPeriodo: true,
  },
};
