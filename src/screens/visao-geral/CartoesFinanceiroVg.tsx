import type { CSSProperties } from 'react';
import { Linha } from '../../charts/Linha';
import { useLargura } from '../../charts/useLargura';
import { BarraIdade } from '../../components/BarraIdade';
import { GrupoPagarLancado } from '../../components/CartaoPagarLancado';
import { CartaoGrande } from '../../components/padrao/CartaoGrande';
import { LinhaDica } from '../../components/Tooltip';
import { Trechos } from '../../components/Trechos';
import type { CartaoInadimplencia, CartaoPagarLancado } from '../../contracts/visaoGeral';
import { formatarRotulo, formatarValor } from '../../format';
import '../../components/CartaoInadimplencia.css';
import '../../components/CartaoProximosDias.css';
import '../../components/CartaoPagarLancado.css';

/**
 * Inadimplência no padrão M3.8 (manual 5.12): cartão grande com o "i" e o sinal no canto, o percentual em
 * tinta, a barra de idade (os mais antigos à esquerda, pelo CSS da seção) e a série de 12 meses. O
 * subtítulo, a explicação e a nota vão para a caixa do título.
 */
export function InadimplenciaVg({ cartao }: { cartao: CartaoInadimplencia }) {
  const { serie, carteira } = cartao;
  const unidade = cartao.percentual.unidade;
  const ultimo = serie.valores.length - 1;
  const titulo = cartao.titulo ?? 'Inadimplência';
  return (
    <CartaoGrande
      titulo={titulo}
      className="inad"
      status={cartao.status}
      explicacaoSimples={cartao.explicacaoSimples}
      textosDaCaixa={[cartao.subtitulo, cartao.explicacao, cartao.nota]}
      telaDestino={cartao.telaDestino}
    >
      <div className="ic2">
        <div className="inad-big">
          <b className="inad-num">{formatarValor(cartao.percentual)}</b>
          <p>
            <Trechos trechos={cartao.texto} />
          </p>
        </div>
        <BarraIdade faixas={carteira} sufixo="da carteira" aria="Carteira a receber por faixa de atraso" />
        <div>
          <Linha
            rotulos={serie.rotulos}
            valores={serie.valores}
            altura={230}
            xGap={56}
            padL={32}
            padR={40}
            piso={0}
            referencia={{ valor: serie.media, rotulo: `média ${formatarRotulo(serie.media, unidade, 1)}` }}
            marcadores={
              ultimo >= 0
                ? [{ i: ultimo, rotulo: formatarRotulo(serie.valores[ultimo] ?? 0, unidade, 1) }]
                : []
            }
            formatarEixo={(v) => formatarRotulo(v, unidade, 0)}
            aria="Inadimplência em 12 meses"
            animar
            dica={(i) => (
              <>
                <b>{serie.rotulos[i]}</b>
                <LinhaDica
                  rotulo="Vencido sobre a carteira"
                  valor={formatarRotulo(serie.valores[i] ?? 0, unidade, 1)}
                />
              </>
            )}
          />
          <p className="note inad-nota">Vencido sobre a carteira, 12 meses</p>
        </div>
      </div>
    </CartaoGrande>
  );
}

/**
 * Contas a pagar lançadas no padrão M3.8: cartão grande com o "i" e o sinal no canto, o percentual em tinta
 * na mesma linha do texto e um gráfico por grupo. Subtítulo, explicação, nota e as notas dos grupos vão para
 * a caixa do título.
 */
export function PagarLancadoVg({ cartao }: { cartao: CartaoPagarLancado }) {
  const [ref, largura] = useLargura<HTMLDivElement>();
  return (
    <CartaoGrande
      titulo={cartao.titulo}
      className="fin"
      status={cartao.status}
      explicacaoSimples={cartao.explicacaoSimples}
      textosDaCaixa={[
        cartao.subtitulo,
        cartao.explicacao,
        cartao.nota,
        ...cartao.grupos.map((g) => g.nota && `${g.nome}: ${g.nota}`),
      ]}
      telaDestino={cartao.telaDestino}
    >
      <div className="lc3" ref={ref}>
        <div className="fx-lead">
          <b className="fx-big">{formatarValor(cartao.percentual)}</b>
          <p>{cartao.texto}</p>
        </div>
        {cartao.grupos.length > 0 && (
          <div
            className={`lg3${cartao.grupos.length === 1 ? ' unico' : ''}`}
            style={{ '--lg-n': Math.min(cartao.grupos.length, 4) } as CSSProperties}
          >
            <p className="lg-cap">{cartao.rotuloGrupos}</p>
            {cartao.grupos.map((g) => (
              <GrupoPagarLancado key={g.nome} grupo={g} largura={largura} />
            ))}
          </div>
        )}
      </div>
    </CartaoGrande>
  );
}
