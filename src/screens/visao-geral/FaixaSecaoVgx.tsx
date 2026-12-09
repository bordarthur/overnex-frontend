import { useId } from 'react';
import { Simbolo } from '../../components/Marca';
import { CaixaExplicativa } from '../../components/padrao/CaixaExplicativa';
import { propsClicavel, useCaixas } from '../../components/padrao/caixas';
import { FormaStatus } from '../../components/padrao/Sinal';
import '../../components/FaixaSecao.css';
import type { Status } from '../../contracts/visaoGeral';
import { ORDEM_STATUS, STATUS } from '../../theme/status';

interface Props {
  idTitulo: string;
  titulo: string;
  modulo: string | null;
  /** "Conta só a Distribuidora": a seção soma só um setor, com outros marcados em Negócios */
  escopo?: string | null;
  resumo: string;
  /** quantos itens da seção (cartões, indicadores no período escolhido) estão em cada status */
  contagem: Record<Status, number>;
}

/**
 * Faixa grafite que abre cada seção da Visão geral no padrão M3.8 (manual 5.1): símbolo, título em Saira 19,
 * etiquetas informativas em contorno cinza e a contagem de status. Clicar na faixa abre o resumo da seção
 * numa caixa explicativa logo abaixo (a seta à direita mostra que abre).
 */
export function FaixaSecaoVgx({ idTitulo, titulo, modulo, escopo, resumo, contagem }: Props) {
  const id = useId();
  const caixas = useCaixas();
  const { className: classeClique, ...clicavel } = propsClicavel(caixas, id);
  const comResumo = Boolean(resumo);
  return (
    <>
      <div className={`vg-band${comResumo ? ` ${classeClique}` : ''}`} {...(comResumo ? clicavel : {})}>
        <Simbolo className="vb-sym" />
        <h3 id={idTitulo}>{titulo}</h3>
        {modulo && (
          <span className="vb-mod" data-testid="etiqueta-modulo">
            Módulo {modulo}
          </span>
        )}
        {escopo && <span className="vb-mod">{escopo}</span>}
        <span className="vb-score" data-testid="contagem-status">
          {ORDEM_STATUS.filter((s) => contagem[s] > 0).map((s) => (
            <span key={s} className={`vb-chip ${STATUS[s].classe}`}>
              <FormaStatus status={s} />
              {contagem[s]} {STATUS[s].rotulo.toLowerCase()}
            </span>
          ))}
        </span>
        {comResumo && <span className="vgx-mais" aria-hidden="true" />}
      </div>
      {comResumo && caixas.aberta === id && (
        <CaixaExplicativa id={id} titulo={titulo} textos={[resumo]} onFechar={caixas.fechar} />
      )}
    </>
  );
}
