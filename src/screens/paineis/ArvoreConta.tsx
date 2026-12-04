import { Segmentado } from '../../components/Segmentado';
import type { Nivel } from './arvoreDre';

// Partes comuns às árvores de contas (DRE e fluxo de caixa realizado).

interface LinhaConta {
  id: string;
  nivel: number;
  nome: string;
}

/** O seletor "Nível de detalhe", só com mais de um nível. */
export function SeletorNivel({
  niveis,
  nivel,
  onMudar,
}: {
  niveis: Nivel[];
  nivel: Nivel;
  onMudar: (n: Nivel) => void;
}) {
  if (niveis.length <= 1) return null;
  return (
    <Segmentado
      rotulo="Nível de detalhe"
      opcoes={niveis.map((n) => ({ id: String(n), rotulo: `Nível ${n}` }))}
      valor={String(nivel)}
      onMudar={(n) => onMudar(Number(n) as Nivel)}
    />
  );
}

interface PropsCelulaConta {
  linha: LinhaConta;
  aberta: boolean;
  temFilhos: boolean;
  onAlternar: (id: string) => void;
  /** recuo de cada nível, em px */
  recuo: number;
}

/** A primeira célula da linha: o nome da conta, com o botão de abrir e fechar quando tem filhos. */
export function CelulaConta({ linha: l, aberta, temFilhos, onAlternar, recuo }: PropsCelulaConta) {
  return (
    <td className="l" style={{ paddingLeft: l.nivel === 0 ? 10 : (l.nivel - 1) * recuo }}>
      {l.nivel === 0 ? (
        l.nome
      ) : temFilhos ? (
        <button type="button" className="acc" aria-expanded={aberta} onClick={() => onAlternar(l.id)}>
          <Seta />
          {l.nome}
        </button>
      ) : (
        <>
          <span className="dre-recuo" />
          {l.nome}
        </>
      )}
    </td>
  );
}

/** As notas de rodapé da árvore. */
export function RodapeArvore({ rodape }: { rodape?: string[] | null }) {
  if (!rodape || rodape.length === 0) return null;
  return (
    <div className="dre-foot">
      {rodape.map((r) => (
        <span key={r}>{r}</span>
      ))}
    </div>
  );
}

function Seta() {
  return (
    <span className="caret" aria-hidden="true">
      <svg viewBox="0 0 10 10">
        <path
          d="M3 1.5L7 5 3 8.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}
