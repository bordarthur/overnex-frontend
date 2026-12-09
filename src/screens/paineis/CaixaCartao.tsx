import { Legenda } from '../../components/Legenda';
import { useId, type ReactNode } from 'react';
import { Explicacao } from '../../components/Explicacao';
import { MarcaDagua } from '../../components/MarcaDagua';
import { CartaoGrande } from '../../components/padrao/CartaoGrande';
import { Pill } from '../../components/Pill';
import { Segmentado } from '../../components/Segmentado';
import { Trechos } from '../../components/Trechos';
import type { CartaoBase } from '../../contracts/painel';
import { STATUS } from '../../theme/status';
import { useChavesDoCartao, type ChaveDoCartao } from './consultaPainel';
import { SeletorCartao } from './SeletorCartao';
import './CaixaCartao.css';

interface Props {
  cartao: CartaoBase;
  /** controle no canto do cabeçalho (ex.: Valor/Volume) */
  controle?: ReactNode;
  /** sem o cabeçalho na tela (o conteúdo já se apresenta); o título fica para o leitor de tela */
  semCabecalho?: boolean;
  children: ReactNode;
}

/** O que todo cartão de painel tem: título, pílula, explicação, subtítulo, legenda, chamada e nota. */
export function CaixaCartao({ cartao, controle, semCabecalho = false, children }: Props) {
  const idTitulo = useId();
  const { legenda = [] } = cartao;
  // filtros da tela que moram neste cartão ("Só lançados" e "Lançados + provisões"); com mais de
  // um (Horizonte e Simular faturamento), cada chave leva o nome dela na frente
  const chaves = useChavesDoCartao(cartao.id);
  const chavesDoCartao = (
    <>
      {chaves.length === 1 && <ControleDaChave chave={chaves[0]!} />}
      {chaves.length > 1 && (
        <div className="card-chaves">
          {chaves.map((c) => (
            <div key={c.id} className="card-chave">
              <span className="card-chave-rotulo" aria-hidden="true">
                {c.rotulo}
              </span>
              <ControleDaChave chave={c} />
            </div>
          ))}
        </div>
      )}
    </>
  );
  const fim = (
    <>
      {cartao.chamada && (
        <div className={`callout ${STATUS[cartao.chamada.status].classe}`}>
          <Trechos trechos={cartao.chamada.texto} />
        </div>
      )}
      {cartao.nota && <p className="note">{cartao.nota}</p>}
    </>
  );
  // cabeçalho do padrão visual M3.8 (opcional, pelo contrato): o título abre a caixa com a explicação
  // e o subtítulo desce para baixo do cabeçalho
  if (cartao.cabecalho === 'vgx' && !semCabecalho)
    return (
      <CartaoGrande
        titulo={cartao.titulo}
        largura={cartao.largura}
        explicacaoSimples={cartao.explicacao}
        textosDaCaixa={[cartao.explicacao ?? cartao.subtitulo]}
        status={cartao.status}
        legenda={legenda.length > 0 && <Legenda itens={legenda} />}
        controle={
          (chaves.length > 0 || controle) && (
            <>
              {chavesDoCartao}
              {controle}
            </>
          )
        }
        id={cartao.id}
      >
        {cartao.subtitulo && <p className="vgx-sub">{cartao.subtitulo}</p>}
        {children}
        {fim}
      </CartaoGrande>
    );
  return (
    <article className={`card s${cartao.largura}`} aria-labelledby={idTitulo}>
      <div className={semCabecalho ? 'visualmente-oculto' : 'card-h'}>
        <div>
          <div className="card-titulo">
            <h2 id={idTitulo}>
              {cartao.titulo} {cartao.status && <Pill status={cartao.status} />}
            </h2>
            {cartao.explicacao && <Explicacao titulo={cartao.titulo} texto={cartao.explicacao} />}
          </div>
          {cartao.subtitulo && <p className="sub">{cartao.subtitulo}</p>}
        </div>
        {legenda.length > 0 && <Legenda itens={legenda} />}
        {chavesDoCartao}
        {controle}
      </div>
      {children}
      {fim}
      <MarcaDagua variante="cartao" />
    </article>
  );
}

/** A chave do cartão: botões lado a lado ou, com muitas opções (`seletor`), o seletor com busca. */
function ControleDaChave({ chave }: { chave: ChaveDoCartao }) {
  if (chave.seletor) return <SeletorCartao chave={chave} />;
  return (
    <Segmentado rotulo={chave.rotulo} opcoes={chave.opcoes} valor={chave.valor} onMudar={chave.onMudar} />
  );
}
