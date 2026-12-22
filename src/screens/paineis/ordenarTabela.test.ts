import { describe, expect, it } from 'vitest';
import type { Celula } from '../../contracts/painel';
import { colunaOrdena, opcoesDaColuna, ordenarPor, primeiroSentido, textoDaLinha } from './ordenarTabela';

const brl = (valor: number): Celula => ({ valor: { valor, unidade: 'brl' } });
const texto = (valor: string): Celula => ({ valor });

describe('ordenar as tabelas', () => {
  it('número pelo número, texto em ordem alfabética, e o "—" vai para o fim nos dois sentidos', () => {
    const celulas = [brl(10), texto('—'), brl(30), brl(20)];
    expect(ordenarPor(celulas, (c) => c, false)).toEqual([brl(30), brl(20), brl(10), texto('—')]);
    expect(ordenarPor(celulas, (c) => c, true)).toEqual([brl(10), brl(20), brl(30), texto('—')]);

    const lojas = [texto('Loja 10'), texto('loja 2'), texto('Ágata')];
    expect(ordenarPor(lojas, (c) => c, true).map((c) => c.valor)).toEqual(['Ágata', 'loja 2', 'Loja 10']);
  });

  it('o "–" (traço curto) da API também é "sem valor": no fim nos dois sentidos e fora do filtro', () => {
    const numeros = [texto('–'), brl(10), brl(30)];
    expect(ordenarPor(numeros, (c) => c, true)).toEqual([brl(10), brl(30), texto('–')]);
    expect(ordenarPor(numeros, (c) => c, false)).toEqual([brl(30), brl(10), texto('–')]);

    const nomes = [texto('–'), texto('Varejo'), texto('—'), texto('Atacado')];
    expect(ordenarPor(nomes, (c) => c, true).map((c) => c.valor)).toEqual(['Atacado', 'Varejo', '–', '—']);
    expect(ordenarPor(nomes, (c) => c, false).map((c) => c.valor)).toEqual(['Varejo', 'Atacado', '–', '—']);
    expect(opcoesDaColuna(nomes)).toEqual(['Atacado', 'Varejo']);
    expect(primeiroSentido(numeros)).toBe(false);
  });

  it('com o `ordem` da API numa célula, a coluna ordena só por ele', () => {
    const celulas: Celula[] = [
      { pill: { status: 'atencao', rotulo: 'Média' }, ordem: 2 },
      { valor: 'sem histórico' },
      { pill: { status: 'saudavel', rotulo: 'Alta' }, ordem: 3 },
    ];
    expect(colunaOrdena(celulas)).toBe(true);
    // número: o primeiro clique é do maior para o menor; sem `ordem`, no fim
    expect(primeiroSentido(celulas)).toBe(false);
    expect(ordenarPor(celulas, (c) => c, false).map((c) => c.ordem ?? null)).toEqual([3, 2, null]);
    expect(opcoesDaColuna(celulas)).toEqual(['Alta', 'Média', 'sem histórico']);
  });

  it('não ordena a pílula sem número, nem números de unidades diferentes', () => {
    expect(colunaOrdena([{ pill: 'critico' }, { pill: 'saudavel' }])).toBe(false);
    expect(colunaOrdena([brl(1), { valor: { valor: 3.8, unidade: 'pct' } }])).toBe(false);
    expect(colunaOrdena([brl(1), brl(2)])).toBe(true);
    // uma célula só com o que ordenar não basta
    expect(colunaOrdena([brl(1), texto('—')])).toBe(false);
  });

  it('a busca olha o que a linha mostra, sem acento', () => {
    expect(
      textoDaLinha([
        { valor: 'Mercantil Aurora', etiqueta: 'parou de comprar' },
        { pill: { status: 'critico', rotulo: 'Baixa' } },
        { valor: 'Fábio', sub: 'Atacado' },
      ]),
    ).toBe('mercantil aurora parou de comprar baixa fabio atacado');
  });
});
