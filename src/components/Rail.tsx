import { Fragment, type ReactNode } from 'react';
import { NavLink, useNavigate } from 'react-router';
import { MENU } from '../app/menu';
import { irAoTopo } from '../app/topo';
import { useAuth } from '../auth/auth';
import type { ClienteSessao } from '../contracts/sessao';
import { CODIGO_DA_TELA, type TelaApp } from '../contracts/telas';
import { ROTULO_TEMA } from '../theme/tema';
import { useTema } from '../theme/useTema';
import { Logotipo, Simbolo } from './Marca';
import './Rail.css';

// Traço dos ícones do menu (os do mockup).
const ICONE = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

const ICONES: Record<TelaApp, ReactNode> = {
  'visao-geral': (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M15.5 8.5l-2 5-5 2 2-5z" />
    </>
  ),
  vendas: (
    <>
      <path d="M3 17l6-6 4 4 8-8" />
      <path d="M15 7h6v6" />
    </>
  ),
  'equipe-comercial': <path d="M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.9z" />,
  clientes: (
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5" />
      <path d="M16 4.6a3.5 3.5 0 010 6.8M18 14.8c1.9.7 3.1 2.4 3.5 5.2" />
    </>
  ),
  // agenda de contatos (mockup M3.2.0)
  carteira: (
    <>
      <path d="M7 3h11a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" />
      <path d="M12.5 11.5a2.4 2.4 0 1 0 0-4.8 2.4 2.4 0 0 0 0 4.8z" />
      <path d="M8.8 16.8c.6-1.8 2-2.8 3.7-2.8s3.1 1 3.7 2.8M3 8h3M3 12h3M3 16h3" />
    </>
  ),
  resultado: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
  'receber-pagar': <path d="M4 8h14l-3-3M20 16H6l3 3" />,
  'fluxo-caixa': (
    <>
      <rect x="3" y="6" width="18" height="13" rx="2.5" />
      <path d="M3 10h18" />
      <circle cx="16.5" cy="14.5" r="1.3" />
    </>
  ),
  pessoas: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2.5" />
      <circle cx="9" cy="10.5" r="2.3" />
      <path d="M5.5 16.5c.6-1.8 1.9-2.8 3.5-2.8s2.9 1 3.5 2.8M15 9h3M15 12.5h3" />
    </>
  ),
  estoque: (
    <>
      <path d="M3 7.5L12 3l9 4.5v9L12 21l-9-4.5z" />
      <path d="M3 7.5l9 4.5 9-4.5M12 12v9" />
    </>
  ),
  // etiqueta de preço com a seta de alta (mockup M3.2.0)
  'compra-preco': (
    <>
      <path d="M3 11.6V4.2A1.2 1.2 0 0 1 4.2 3h7.4c.3 0 .6.1.8.4l7.6 7.6a1.2 1.2 0 0 1 0 1.7l-7.4 7.4a1.2 1.2 0 0 1-1.7 0L3.4 12.4a1.2 1.2 0 0 1-.4-.8z" />
      <circle cx="7.6" cy="7.6" r="1.5" />
      <path d="M10.5 15.5l4-4M12 11.5h2.5V14" />
    </>
  ),
  // caminhão (mockup M3.2.0)
  logistica: (
    <>
      <path d="M2 6h12v10H2zM14 9.5h4l3 3.5v3h-7" />
      <circle cx="6" cy="18" r="1.8" />
      <circle cx="17.5" cy="18" r="1.8" />
    </>
  ),
  // carrinho (mockup M3.2.0)
  compras: (
    <>
      <path d="M3 4h2.2l2.3 10.4a1.6 1.6 0 0 0 1.6 1.3h8.1a1.6 1.6 0 0 0 1.6-1.2L21 8H6.1" />
      <circle cx="9" cy="20" r="1.5" />
      <circle cx="17" cy="20" r="1.5" />
    </>
  ),
};

interface PropsRail {
  clienteSlug: string;
  dadosFicticios: boolean;
  /** Códigos das telas liberadas (`telas` de /api/sessao). O menu só mostra essas; sem a sessão, nenhuma. */
  telas: string[];
  /** A escolha da bandeja "Negócios" (`?unidades=…`), levada de tela em tela; vazio sem escolha. */
  busca?: string;
  /** As empresas que a pessoa pode abrir. Com mais de uma, o rail ganha o seletor de empresa. */
  clientes: ClienteSessao[];
  /** Quem abre a Gestão (`gestao` da sessão: Admin BORD e consultor): mostra o atalho para ela. */
  gestao: boolean;
}

/** Coluna de navegação grafite. Vira barra inferior no celular. */
export function Rail({ clienteSlug, dadosFicticios, telas, busca = '', clientes, gestao }: PropsRail) {
  const { modo, alternar } = useTema();
  const { usuario, sair } = useAuth();
  const grupos = MENU.map((g) => ({
    ...g,
    telas: g.telas.filter((t) => telas.includes(CODIGO_DA_TELA[t.rota])),
  })).filter((g) => g.telas.length > 0);
  return (
    <aside className="rail" aria-label="Navegação">
      <Logotipo className="logo" rotulo="Overnex, seu farol de decisões" />
      <Simbolo className="sym" rotulo="Overnex" />
      {clientes.length > 1 && <SeletorEmpresa clientes={clientes} atual={clienteSlug} />}
      <nav
        className="nav"
        aria-label="Painéis"
        // Clicar na tela que já está aberta não troca de rota; aí só volta ao topo.
        onClick={(e) => {
          if ((e.target as Element).closest('a')?.getAttribute('aria-current') === 'page') irAoTopo();
        }}
      >
        {grupos.map((g) => (
          <Fragment key={g.grupo}>
            <span className="ngroup">{g.grupo}</span>
            {g.telas.map((t) => (
              <NavLink
                key={t.rota}
                to={{ pathname: `/${clienteSlug}/${t.rota}`, search: busca }}
                title={t.rotulo}
              >
                <svg {...ICONE} aria-hidden="true">
                  {ICONES[t.rota]}
                </svg>
                <span>{t.rotulo}</span>
              </NavLink>
            ))}
          </Fragment>
        ))}
        {gestao && (
          <>
            <span className="ngroup">Interno BORD</span>
            <NavLink to="/gestao" title="Gestão">
              <svg {...ICONE} aria-hidden="true">
                <path d="M4 6h10M18 6h2M4 12h3M11 12h9M4 18h11M19 18h1" />
                <circle cx="16" cy="6" r="2" />
                <circle cx="9" cy="12" r="2" />
                <circle cx="17" cy="18" r="2" />
              </svg>
              <span>Gestão</span>
            </NavLink>
          </>
        )}
      </nav>
      <div className="rail-foot">
        {dadosFicticios && <span>Dados fictícios</span>}
        <button className="theme" type="button" onClick={alternar}>
          Tema: {ROTULO_TEMA[modo]}
        </button>
      </div>
      <div className="conta">
        {usuario && (
          <div className="conta-quem">
            <span className="conta-nome">{usuario.nome ?? usuario.email}</span>
            {usuario.nome && <span className="conta-email">{usuario.email}</span>}
          </div>
        )}
        <button className="sair" type="button" title="Sair" onClick={() => void sair()}>
          <svg {...ICONE} aria-hidden="true">
            <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" />
            <path d="M10 8l-4 4 4 4" />
            <path d="M6 12h10" />
          </svg>
          <span>Sair</span>
        </button>
      </div>
    </aside>
  );
}

/**
 * Troca de empresa: abre a outra empresa na primeira tela liberada dela. No rail estreito e no
 * celular fica só a sigla, com a lista por cima (o mesmo `<select>`, invisível).
 */
function SeletorEmpresa({ clientes, atual }: { clientes: ClienteSessao[]; atual: string }) {
  const navegar = useNavigate();
  const aberta = clientes.find((c) => c.slug === atual);
  return (
    <label className="rail-empresa">
      <span className="rail-empresa-sigla" aria-hidden="true">
        {aberta?.sigla ?? '?'}
      </span>
      <span className="visualmente-oculto">Empresa</span>
      <select value={aberta ? atual : ''} onChange={(e) => void navegar(`/${e.target.value}`)}>
        {/* a URL pede uma empresa que não é da pessoa */}
        {!aberta && (
          <option value="" disabled>
            Escolha a empresa
          </option>
        )}
        {clientes.map((c) => (
          <option key={c.slug} value={c.slug}>
            {c.nome}
          </option>
        ))}
      </select>
    </label>
  );
}
