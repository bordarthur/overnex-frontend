import { classeDoStatus } from '../../../components/padrao/status';
import { Sinal } from '../../../components/padrao/Sinal';
import type { CartaoEqDestaques } from '../../../contracts/equipe';
import './Equipe.css';

/**
 * "Destaques do mês": um quadro por pessoa, com filete e sinal do status, a linha de cima pronta
 * ("Destaque · Mais vendas", "Atenção! Precisa de apoio"), o nome em Saira 26 e o texto. Sem moldura.
 */
export function DestaquesMes({ cartao }: { cartao: CartaoEqDestaques }) {
  return (
    <section className="eq-destaques" data-cartao={cartao.id} aria-label={cartao.titulo}>
      {cartao.itens.map((it) => (
        <article key={`${it.rotulo}-${it.titulo}`} className={`vgx-tile st-${classeDoStatus(it.status)}`}>
          <div className="vgx-t-h">
            <h3 className="vgx-t-l">{it.rotulo}</h3>
            <Sinal status={it.status} />
          </div>
          <b className="eq-nome">{it.titulo}</b>
          <p className="vgx-t-c">{it.texto}</p>
        </article>
      ))}
    </section>
  );
}
