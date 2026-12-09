import { Bloco, BlocosLadoALado } from '../../../components/padrao/BlocosLadoALado';
import { CartaoGrande } from '../../../components/padrao/CartaoGrande';
import { ItemLegenda, LegendaGrafico } from '../../../components/padrao/LegendaGrafico';
import { Trechos } from '../../../components/Trechos';
import type { CartaoClCesta } from '../../../contracts/clientes';
import { LinhaCl } from './LinhaCl';
import './Clientes.css';

const ALTO = 220;

/**
 * Itens por atendimento e valor por item, lado a lado: o ticket é a quantidade de itens vezes o valor de
 * cada item. As duas linhas mês a mês, com o mês corrente tracejado e a média, se vier.
 */
export function Cesta({ cartao: c }: { cartao: CartaoClCesta }) {
  const L = c.legenda;
  const temMedia = [c.itens, c.valorItem].some((s) => s.referencia?.tipo === 'media');
  return (
    <CartaoGrande
      titulo={c.titulo}
      largura={c.largura}
      explicacaoSimples={c.explicacaoSimples}
      textosDaCaixa={[c.explicacao]}
      regra={c.regra}
      telaDestino={c.telaDestino}
      status={c.status}
      id={c.id}
      className="cl-card cl-ce"
      legenda={
        <LegendaGrafico>
          <ItemLegenda marca="real" nome={L.fechado} />
          <ItemLegenda marca="prev" nome={L.atual} />
          {temMedia && L.media && <ItemLegenda marca="cl-media" nome={L.media} />}
        </LegendaGrafico>
      }
    >
      <BlocosLadoALado>
        {[c.itens, c.valorItem].map((s) => (
          <Bloco
            key={s.titulo}
            titulo={s.titulo}
            apoio={s.apoio}
            leitura={s.leitura.length > 0 && <Trechos trechos={s.leitura} />}
          >
            <LinhaCl serie={s} alto={ALTO} />
          </Bloco>
        ))}
      </BlocosLadoALado>
    </CartaoGrande>
  );
}
