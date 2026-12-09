import { CartaoGrande, Leitura } from '../../../components/padrao/CartaoGrande';
import { classeDoStatus, setaDoDelta } from '../../../components/padrao/status';
import { Trechos } from '../../../components/Trechos';
import type { CartaoVdFatores } from '../../../contracts/vendas';
import { formatarValor } from '../../../format';
import './Vendas.css';

/**
 * Por que a meta escorrega: o faturamento projetado contra a meta e os três fatores da conta (clientes ×
 * pedidos por cliente × ticket), em quadros empilhados (manual 5.10). O quadro em atenção ou crítico ganha
 * fundo e borda na cor do status; o saudável fica neutro.
 */
export function Fatores({ cartao: c }: { cartao: CartaoVdFatores }) {
  const t = c.total;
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
      className="vd-ft"
    >
      <div className="vd-ft-b">
        <div className="vd-ft-tot">
          <span className="vd-ft-l">{t.rotulo}</span>
          <b className="vd-num">{formatarValor(t.valor)}</b>
          <span className="vgx-t-c">
            <span className={`vgx-t-d ${t.deltaRuim ? 't-crit' : 't-ok'}`}>
              {setaDoDelta(t.delta)}
              {t.delta}
            </span>{' '}
            {t.curto}
          </span>
        </div>
        <div className="vd-ft-eq" aria-hidden="true">
          {c.equacao}
        </div>
        <ol className="vd-ft-lista">
          {c.fatores.map((f) => {
            const classe = classeDoStatus(f.status);
            return (
              <li key={f.nome} className={`vd-ft-q st-${classe}`}>
                {f.operador && (
                  <span className="vd-ft-op" aria-hidden="true">
                    {f.operador}
                  </span>
                )}
                <span className="vd-ft-n">{f.nome}</span>
                <div className="vd-ft-c">
                  <div>
                    <span>{c.colunas.projecao}</span>
                    <b>{f.projecao}</b>
                  </div>
                  <div>
                    <span>{c.colunas.meta}</span>
                    <b>{f.meta}</b>
                  </div>
                  <div>
                    <span>{c.colunas.diferenca}</span>
                    <b className={f.neutro ? 'vd-neutro' : `t-${classe}`}>
                      {f.neutro ? '' : setaDoDelta(f.diferenca)}
                      {f.diferenca}
                    </b>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
        <Leitura>
          <Trechos trechos={c.conclusao} />
        </Leitura>
      </div>
    </CartaoGrande>
  );
}
