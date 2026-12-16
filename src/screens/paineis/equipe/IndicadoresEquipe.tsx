import { useMemo, useState } from 'react';
import { Segmentado } from '../../../components/Segmentado';
import type { CartaoEqIndicadores } from '../../../contracts/equipe';
import { Grade } from '../TabelaCartao';
import { MolduraEquipe } from './MolduraEquipe';

/**
 * "Indicadores por vendedor": a tabela do report com a chave dos grupos de colunas (Vendas e projeção,
 * Ritmo diário…). Os grupos, as colunas de cada um e os rótulos vêm da API; o front só mostra as colunas
 * do grupo escolhido. Os filtros de coluna valem no grupo que tem a coluna.
 */
export function IndicadoresEquipe({ cartao }: { cartao: CartaoEqIndicadores }) {
  const { grupos } = cartao;
  const [escolhido, setEscolhido] = useState<string | null>(null);
  const grupo =
    grupos.find((g) => g.id === escolhido) ?? grupos.find((g) => g.id === cartao.grupoPadrao) ?? grupos[0];

  const tabela = useMemo(() => {
    if (!grupo) return cartao;
    const indices = grupo.colunas.filter((i) => i >= 0 && i < cartao.colunas.length);
    return {
      ...cartao,
      colunas: indices.map((i) => cartao.colunas[i]!),
      linhas: cartao.linhas.map((l) => ({ ...l, celulas: indices.map((i) => l.celulas[i] ?? {}) })),
      filtros: (cartao.filtros ?? [])
        .filter((f) => indices.includes(f.coluna))
        .map((f) => ({ ...f, coluna: indices.indexOf(f.coluna) })),
    };
  }, [cartao, grupo]);

  return (
    <MolduraEquipe
      cartao={cartao}
      controle={
        grupo &&
        grupos.length > 1 && (
          <Segmentado
            rotulo={cartao.rotuloGrupos}
            opcoes={grupos.map((g) => ({ id: g.id, rotulo: g.rotulo }))}
            valor={grupo.id}
            onMudar={setEscolhido}
          />
        )
      }
    >
      <div className="eq-tabela">
        <Grade
          // outro grupo, outra tabela: a ordem e a busca começam de novo
          key={grupo?.id}
          tabela={tabela}
          cartao={cartao}
          aviso={cartao.vazio ?? 'Nada para mostrar com esses filtros.'}
          rotulos
          limite={cartao.limite ?? undefined}
        />
      </div>
    </MolduraEquipe>
  );
}
