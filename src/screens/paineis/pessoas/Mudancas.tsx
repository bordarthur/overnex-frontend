import { useId } from 'react';
import { LinhaDeNumeros } from '../../../components/padrao/LinhaDeNumeros';
import type { CartaoPesMudancas } from '../../../contracts/pessoas';

/** "O que mudou na equipe": o título da seção e a linha de números, sem cartão em volta (mockup M3.9.5). */
export function Mudancas({ cartao }: { cartao: CartaoPesMudancas }) {
  const idTitulo = useId();
  return (
    <section className="pes-mudancas" aria-labelledby={idTitulo} data-cartao={cartao.id}>
      <h2 id={idTitulo}>{cartao.titulo}</h2>
      <LinhaDeNumeros grupos={[{ itens: cartao.itens }]} />
    </section>
  );
}
