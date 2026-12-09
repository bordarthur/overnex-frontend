import type { CSSProperties } from 'react';
import type { Cartao } from '../../../contracts/painel';
import { CartaoPainel } from '../CartaoPainel';
import type { PropsCartoesTela } from '../CartoesDaTela';
import './Pessoas.css';

type Bloco = { tipo: 'um'; cartao: Cartao } | { tipo: 'par'; cartoes: Cartao[] };

/**
 * Junta os cartões na ordem da API: o de largura inteira fica sozinho; os mais estreitos, em seguida, vão
 * lado a lado até completar a linha de 12, na proporção das larguras.
 */
function blocos(cartoes: Cartao[]): Bloco[] {
  const saida: Bloco[] = [];
  let linha: Cartao[] = [];
  let soma = 0;
  const fechar = () => {
    if (linha.length === 1) saida.push({ tipo: 'um', cartao: linha[0]! });
    else if (linha.length > 1) saida.push({ tipo: 'par', cartoes: linha });
    linha = [];
    soma = 0;
  };
  for (const c of cartoes) {
    if (c.largura === 12) {
      fechar();
      saida.push({ tipo: 'um', cartao: c });
      continue;
    }
    if (soma + c.largura > 12) fechar();
    linha.push(c);
    soma += c.largura;
    if (soma >= 12) fechar();
  }
  fechar();
  return saida;
}

/**
 * Cartões do Pessoas no padrão M3.8 (mockup M3.9.5): uma coluna só, com os pares lado a lado (Cargos e
 * salários com Folha por setor; Turnover por setor com Tempo de casa). Quem forma par é a largura que
 * vem da API, não o nome do cartão.
 */
export function CartoesPessoas({ cartoes }: PropsCartoesTela) {
  return (
    <div className="pes-painel">
      {blocos(cartoes).map((b) =>
        b.tipo === 'um' ? (
          <CartaoPainel key={b.cartao.id} cartao={b.cartao} />
        ) : (
          <div
            key={b.cartoes.map((c) => c.id).join('+')}
            className="pes-pair"
            style={
              { '--pes-par': b.cartoes.map((c) => `minmax(0, ${c.largura}fr)`).join(' ') } as CSSProperties
            }
          >
            {b.cartoes.map((c) => (
              <CartaoPainel key={c.id} cartao={c} />
            ))}
          </div>
        ),
      )}
    </div>
  );
}
