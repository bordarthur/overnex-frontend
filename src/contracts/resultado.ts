// Contrato do painel Resultado no padrão visual M3.8 (mockup M3.10.3, res.html, #/demo/resultado). Os
// cartões continuam os de sempre (`graficos`, `dre`, `barra-partes`, `desvios`, `tabela`), com
// `cabecalho: 'vgx'` para o cabeçalho do padrão novo; aqui ficam só os campos a mais, todos opcionais.
// Hoje escrito à mão; no futuro estes tipos serão gerados do OpenAPI da API.
// Como no resto do contrato, tudo vem pronto: números, textos, nomes de legenda e de opção.

import type { CartaoGraficos } from './painel';

/** Uma opção de cores do gráfico mensal ("Azul e laranja", "Cinza e vermelho"); a primeira é a padrão. */
export interface PaletaResultado {
  // 'azul-laranja': a barra no orçamento em azul e a pior em laranja (o padrão do app);
  // 'cinza-vermelho': as cores de antes (cinza e vermelho)
  id: 'azul-laranja' | 'cinza-vermelho';
  rotulo: string;
}

/**
 * "Resultado mês a mês contra o orçado": o cartão `graficos` com a legenda e a chave de cores numa linha
 * embaixo do cabeçalho. A legenda é a `legenda` do cartão (marcas `quadrado-azul`, `quadrado-laranja` e
 * `pontilhada`, que trocam de cor com a paleta).
 */
export interface CartaoMesAMes extends CartaoGraficos {
  paletas: PaletaResultado[];
  // nome da chave para o leitor de tela ("Cores do gráfico mensal")
  rotuloPaletas?: string | null;
}

/** O cartão de gráficos veio com a chave de cores (o mês a mês do Resultado). */
export const ehCartaoMesAMes = (c: { tipo: string }): c is CartaoMesAMes =>
  c.tipo === 'graficos' && Array.isArray((c as Partial<CartaoMesAMes>).paletas);
