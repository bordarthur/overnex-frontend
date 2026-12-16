import { Sinal } from '../../components/padrao/Sinal';
import type { Celula } from '../../contracts/painel';
import { formatarExibicao, formatarRotulo } from '../../format';
import { sinalDaCelula } from './classeCelula';
import { LinkParaTela } from './LinkParaTela';
import './Bcg.css';
import './Celula.css';
import './Estoque.css';
import './Segmentos.css';

/**
 * O que vai dentro de uma célula: seta, número formatado, etiqueta, farol, a Classe BCG, o atalho,
 * a linha de baixo e a barra pequena. Com `curto`, o número sai no formato dos eixos (6,64 mi, 26 d).
 * O status não pinta o número (manual M3.8, regra 1): fora das tabelas em `matriz` (calor, tendência,
 * semana a semana), o farol da célula é o sinal de 10 px antes do número, que fica em tinta.
 */
export function ConteudoCelula({
  celula: c,
  curto = false,
  matriz = false,
}: {
  celula: Celula;
  curto?: boolean;
  matriz?: boolean;
}) {
  const sinal = sinalDaCelula(c, matriz);
  const numero = c.valor != null && typeof c.valor !== 'string' ? c.valor.valor : null;
  const seta = c.seta && numero ? (numero > 0 ? '▲ ' : '▼ ') : '';
  return (
    <>
      {c.marca && <span className="tag-marca">{c.marca}</span>}
      {c.amostra && <i className={`seg-amostra seg-${c.amostra}`} aria-hidden="true" />}
      {c.quadrante && (
        <span className={`cel-quadrante q-${c.quadrante.id}`}>
          <i className="qd" aria-hidden="true" />
          {c.quadrante.rotulo}
        </span>
      )}
      {c.valor != null &&
        (typeof c.valor === 'string' ? (
          sinal ? (
            <span className="cel-num">
              <Sinal status={sinal} tamanho="texto" /> {c.valor}
            </span>
          ) : (
            c.valor
          )
        ) : (
          // o número não quebra no meio ("R$ 2,39 mi") quando a célula quebra o texto, no celular
          <span className="cel-num">
            {sinal && (
              <>
                <Sinal status={sinal} tamanho="texto" />{' '}
              </>
            )}
            {seta}
            {curto
              ? formatarRotulo(c.valor.valor, c.valor.unidade, c.valor.casas)
              : formatarExibicao(c.valor, { comSinal: c.comSinal })}
          </span>
        ))}
      {c.etiqueta && (
        <span className={c.tomEtiqueta === 'vermelho' ? 'tagn vermelha' : 'tagn'}>{c.etiqueta}</span>
      )}
      {/* farol (manual 5.5 e 5.20): só o sinal; com o texto da API ("Ligar hoje"), o sinal antes da palavra */}
      {c.pill &&
        (typeof c.pill === 'string' ? (
          <span className="cel-farol">
            <Sinal status={c.pill} tamanho="texto" />
          </span>
        ) : (
          <span className="cel-farol">
            <Sinal status={c.pill.status} tamanho="texto" />
            {c.pill.rotulo}
          </span>
        ))}
      {c.link && <LinkParaTela link={c.link} className="link cel-link" />}
      {c.sub && <span className="r-sub cel-sub">{c.sub}</span>}
      {c.barra && (
        <span className="cel-barra" aria-hidden="true">
          <i
            className={`ef-${c.barra.estilo}`}
            style={{ width: `${Math.max(0, Math.min(1, c.barra.proporcao)) * 100}%` }}
          />
        </span>
      )}
    </>
  );
}
