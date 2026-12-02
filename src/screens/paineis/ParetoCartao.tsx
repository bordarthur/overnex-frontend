import { useState } from 'react';
import { CampoBusca } from '../../components/CampoBusca';
import { Trechos } from '../../components/Trechos';
import type { CartaoPareto } from '../../contracts/painel';
import { formatarValor, semAcento } from '../../format';
import { CaixaCartao } from './CaixaCartao';
import { LinkParaTela } from './LinkParaTela';
import './Pareto.css';

/** Até quantos achados a busca mostra. */
const MAX_ACHADOS = 12;

type Item = CartaoPareto['itens'][number];

/**
 * Concentração (Pareto): os primeiros itens com a barra, a participação e o acumulado, a linha de corte e
 * a soma dos outros; a busca procura em todos (Concentração de fornecedores, no Compras).
 */
export function ParetoCartao({ cartao }: { cartao: CartaoPareto }) {
  const [busca, setBusca] = useState('');
  const fv = (v: number) => formatarValor({ valor: v, ...cartao.escala });
  // só geometria: a maior barra ocupa o trilho todo
  const maior = Math.max(1, ...cartao.itens.map((i) => i.valor));
  const q = semAcento(busca.trim());
  const achados = q ? cartao.itens.filter((i) => semAcento(i.nome).includes(q)).slice(0, MAX_ACHADOS) : null;

  const linha = (it: Item) => (
    <li key={it.id} className="par">
      <span className="par-pos">{it.posicao}</span>
      <span className="par-nome" title={it.sub ? `${it.nome} · ${it.sub}` : it.nome}>
        {it.nome}
      </span>
      <b className="par-v">{fv(it.valor)}</b>
      <span className="par-trilho" aria-hidden="true">
        <span style={{ width: `${(it.valor / maior) * 100}%` }} />
      </span>
      <span className="par-pct">
        {formatarValor(it.participacao)} · {cartao.rotuloAcumulado} {formatarValor(it.acumulado)}
      </span>
    </li>
  );

  return (
    <CaixaCartao cartao={cartao} controle={cartao.link && <LinkParaTela link={cartao.link} />}>
      {cartao.destaque && (
        <div className="par-topo">
          <b>{formatarValor(cartao.destaque.valor)}</b>
          <span>
            <Trechos trechos={cartao.destaque.texto} />
          </span>
        </div>
      )}
      {cartao.busca && (
        <div className="par-busca">
          <CampoBusca rotulo={cartao.busca.rotulo} valor={busca} onMudar={setBusca} />
        </div>
      )}
      {achados ? (
        <ul className="pars" aria-label={cartao.titulo}>
          {achados.length > 0 ? (
            achados.map(linha)
          ) : (
            <li className="par-vazio muted" role="status">
              {cartao.vazio ?? 'Nada com esse nome.'}
            </li>
          )}
        </ul>
      ) : (
        <ul className="pars" aria-label={cartao.titulo}>
          {cartao.itens.slice(0, cartao.limite).flatMap((it) =>
            cartao.corte && it.posicao === cartao.corte.posicao
              ? [
                  linha(it),
                  <li key="corte" className="par-corte">
                    {cartao.corte.rotulo}
                  </li>,
                ]
              : [linha(it)],
          )}
          {cartao.outros && (
            <li className="par outros">
              <span className="par-pos" />
              <span className="par-nome">{cartao.outros.rotulo}</span>
              <b className="par-v">{fv(cartao.outros.valor)}</b>
              <span className="par-trilho" aria-hidden="true" />
              <span className="par-pct">{formatarValor(cartao.outros.participacao)}</span>
            </li>
          )}
        </ul>
      )}
    </CaixaCartao>
  );
}
