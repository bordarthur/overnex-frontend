import { useEffect, useId, useRef, useState } from 'react';
import { Chave } from '../../components/Chave';
import { Chip } from '../../components/Chip';
import type { OpcaoFiltro } from '../../contracts/painel';
import { semAcento } from '../../format';
import type { ChaveDoCartao } from './consultaPainel';
import './SeletorCartao.css';

/**
 * A chave de um cartão com muitas opções (a seção ou o item, no Compra × preço): o chip abre uma caixa
 * com busca, as seções em pílulas e os itens em lista, e a chave opcional "só os itens da curva A".
 * Escolher refaz a consulta da tela, como qualquer filtro.
 */
export function SeletorCartao({ chave }: { chave: ChaveDoCartao }) {
  const [aberto, setAberto] = useState(false);
  const [busca, setBusca] = useState('');
  const [soCurvaA, setSoCurvaA] = useState(false);
  const caixa = useRef<HTMLDivElement>(null);
  const botao = useRef<HTMLButtonElement>(null);
  const campo = useRef<HTMLInputElement>(null);
  const idCaixa = useId();
  const curvaA = chave.seletor?.curvaA;
  const atual = chave.opcoes.find((o) => o.id === chave.valor) ?? chave.opcoes[0];

  const fechar = (devolverFoco: boolean) => {
    setAberto(false);
    if (devolverFoco) botao.current?.focus();
  };

  // fecha com Esc e com o clique fora
  useEffect(() => {
    if (!aberto) return;
    const fora = (e: PointerEvent) => {
      if (!caixa.current?.contains(e.target as Node)) setAberto(false);
    };
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        fechar(true);
      }
    };
    document.addEventListener('pointerdown', fora, true);
    document.addEventListener('keydown', tecla);
    campo.current?.focus();
    return () => {
      document.removeEventListener('pointerdown', fora, true);
      document.removeEventListener('keydown', tecla);
    };
  }, [aberto]);

  const q = semAcento(busca.trim());
  const casa = (o: OpcaoFiltro) => !q || semAcento(`${o.rotulo} ${o.sub ?? ''}`).includes(q);
  const secoes = chave.opcoes.filter((o) => o.grupo !== 'item' && casa(o));
  const itens = chave.opcoes.filter((o) => o.grupo === 'item' && (!soCurvaA || o.curvaA) && casa(o));
  const escolher = (id: string) => {
    fechar(true);
    if (id !== chave.valor) chave.onMudar(id);
  };

  return (
    <div className="sel-cartao" ref={caixa}>
      <Chip
        ref={botao}
        rotulo={chave.rotulo}
        valor={atual?.rotulo ?? ''}
        ativo={chave.valor !== chave.opcoes[0]?.id}
        aberto={aberto}
        idMenu={idCaixa}
        onClick={() => {
          setBusca('');
          setAberto((a) => !a);
        }}
      />
      {aberto && (
        <div id={idCaixa} className="sel-pop" role="dialog" aria-label={`Escolher: ${chave.rotulo}`}>
          <input
            ref={campo}
            type="search"
            className="busca sel-pop-busca"
            placeholder="Procurar seção ou item"
            aria-label="Procurar seção ou item"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
          />
          {curvaA && (
            <div className="sel-pop-80">
              <Chave rotulo={curvaA.rotulo} ligada={soCurvaA} onMudar={setSoCurvaA} />
              <span className="sel-pop-80-n">
                {curvaA.itens} de {curvaA.total} itens
              </span>
            </div>
          )}
          <div className="sel-pop-lista">
            {secoes.length > 0 && (
              <>
                <div className="sel-pop-g">Seções</div>
                <div role="listbox" aria-label="Seções" className="sel-pop-secoes">
                  {secoes.map((o) => (
                    <button
                      key={o.id}
                      type="button"
                      role="option"
                      aria-selected={o.id === chave.valor}
                      className="sel-pilula"
                      onClick={() => escolher(o.id)}
                    >
                      {o.rotulo}
                    </button>
                  ))}
                </div>
              </>
            )}
            {itens.length > 0 && (
              <>
                <div className="sel-pop-g">
                  {soCurvaA && curvaA ? `Itens · os ${curvaA.itens} que fazem 80% da receita` : 'Itens'}
                </div>
                <div role="listbox" aria-label="Itens">
                  {itens.map((o) => (
                    <button
                      key={o.id}
                      type="button"
                      role="option"
                      aria-selected={o.id === chave.valor}
                      className="sel-op"
                      onClick={() => escolher(o.id)}
                    >
                      <span>{o.rotulo}</span>
                      {o.sub && <span className="sel-op-sub">{o.sub}</span>}
                    </button>
                  ))}
                </div>
              </>
            )}
            {secoes.length + itens.length === 0 && <p className="sel-pop-vazio">Nada com esse nome.</p>}
          </div>
        </div>
      )}
    </div>
  );
}
