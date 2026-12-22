# Overnex frontend

Painéis de gestão (BI) para clientes da LANN. Este repositório é só o front; a API fica no `overnex-backend` (`C:\Users\arthur bord\Documents\overnex-backend`). Detalhes de rotas, login, mock e estrutura de pastas estão no `README.md`; o que está feito e pendente, no `TODO.md`.

## Combinados

- Tudo em português: código, comentários, textos da tela, commits e PRs.
- Não fazer commit, push, merge nem abrir PR sem pedido.
- Ao terminar um trabalho, rodar as checagens abaixo e dizer o que foi e o que não foi testado, inclusive se abriu ou não no navegador.
- Mudança que depende do back: escrever um prompt pronto para o usuário colar na sessão do `overnex-backend`, com o contrato esperado (rota, corpo, status e textos de erro).

## Stack e comandos

React 19 + TypeScript + Vite 7 + TanStack Query 5 + react-router 7 (modo declarativo). Testes com Vitest + Testing Library (sem MSW). CSS puro, um arquivo ao lado de cada componente, com os tokens de `src/theme/tokens.css`.

```bash
npm run dev   # http://localhost:5173
npm run preview:cloudflare   # build e o Worker do Cloudflare em http://localhost:8787
npm run format:check && npm run lint && npm run typecheck && npm test && npm run build
```

O CI (`.github/workflows/ci.yml`, job `verificar`) roda as mesmas checagens e monta o Worker sem publicar (`wrangler deploy --dry-run`).

## Regras do código

- **O front não calcula.** Todo número, status, texto e rótulo de dado vem pronto da API; o front só formata e desenha. Ordenar e filtrar o que veio não é calcular: as tabelas dos painéis ordenam pelo que a célula mostra, e a API desliga a tabela ou a coluna em que a ordem é o sentido (decisão de 04/12/2026).
- **Nada fixo de seção ou indicador** no código: os nomes vêm do contrato.
- **Segurança:**
  - CSP restritiva em `public/_headers` (cabeçalhos do Cloudflare): nada de domínio externo, `data:` URI, Google Fonts ou HTML cru;
  - o access token fica só na memória, nunca em `localStorage` ou `sessionStorage`;
  - o slug do cliente na URL é só o pedido de quem navega: vai em `?cliente=` de toda chamada, e quem decide o acesso é a API, pelo token (slug que a pessoa não pode abrir responde 403).
- **Cores:** seguem as do mockup, também fora de status (séries em azul ou laranja, chave ligada em verde, a receber em azul e a pagar em vermelho; decisão de 09/11/2026, no lugar da de 28/10/2026). Status continua só com `--ok` (azul), `--warn` e `--crit`, e as cores da marca (`--neon`, `--verde`) nunca indicam status. Cor fora de status usa token ou estilo próprio (`serie-azul`, `--fluxo-entra`), não a classe de status. Degradê só para evolução ou sequência (meses, faixas de atraso, etapas em ordem); categoria tem cor distinta, da paleta `--cat-1` a `--cat-7` na ordem fixa (séries do empilhado); distribuição % fica em cinza (decisão de 15/12/2026). Exceção: as curvas A, B e C da Curva ABC (Clientes e Carteira) têm uma cor cada, `--cat-1`, `--cat-2` e `--cat-3` (22/12/2026, pedido da tarefa 18697); as faixas de ticket continuam em cinza. Exceção: os segmentos da Matriz RFV ficam nas cores do mockup, na escala do status (azul, âmbar, vermelho e cinza; decisão de 15/12/2026, pedido do usuário). Paleta nova passa no validador de cores antes de entrar.
- **Tema:** só o claro, por enquanto (decisão de 04/12/2026). O escuro e o automático saíram, com o botão "Tema"; não criar estilo de escuro (`prefers-color-scheme`, `data-theme`).
- **Mockups de referência** (`overnex-mockup-parcial-G1-m1.6`, `overnex-mockup-login-m2_0_0`) não ficam no repositório. Quando o usuário traz um mockup, segue-se o mockup e avisa-se o que não encaixa nas regras ou no back, para ele decidir.

## Ambiente de desenvolvimento

- **Esta máquina (Windows):** não tem Docker, Postgres nem Python. Os testes com banco do back nunca rodaram aqui.
- **Fonte dos dados** (`.env`, ver `.env.example`):
  - `VITE_API_MODO=mock` usa a fixture, com o estado da tela escolhido por `VITE_MOCK_CENARIO`;
  - `VITE_API_MODO=api` usa a API local, que o Vite repassa de `/api` para `127.0.0.1:8001` (a API sobe com `uv run fastapi dev --port 8001`).
- **Login** (`VITE_AUTH_MODO`):
  - `fake` (padrão) aceita qualquer e-mail. Senhas especiais: `errada`, `bloqueada` e `expira`. O link `/definir-senha?token_hash=vencido&type=recovery` mostra o link vencido;
  - `api` usa `/api/auth/*`.
- **Pessoas do login fake** (pelo começo do e-mail; ver `src/auth/personasFake.ts`): `dora@…` é o Admin BORD, `caio@…` o consultor com duas empresas e `joana@…` a conta sem empresa (só no mock); qualquer outro e-mail é o usuário de desenvolvimento. Dora (`…0000000000ad`) e Caio (`…0000000000c0`) existem no seed local do back.
- **Cliente e usuário de desenvolvimento:** PJ Cortes (slug `pj-cortes`, uma empresa) e `diretoria@lannconsult.com.br`. O token fake é `fake:0d000000-0000-4000-8000-0000000001a1`; a API local só o aceita com `AMBIENTE=dev` e `AUTH_FAKE=1`.

## Decisões em vigor

- **Publicação** (decisão de 19/11/2026, no lugar do Azure Static Web Apps):
  - o front roda num Worker do Cloudflare com os arquivos do site (`wrangler.jsonc`), e só `/api/*` passa pelo código do Worker (`worker/index.ts`), que repassa para a API no Azure App Service;
  - o Worker põe o IP de quem navega no `X-Forwarded-For` e o segredo `PROXY_SEGREDO` no `X-Proxy-Segredo`, descartando os que vierem de fora; `API_ORIGEM` e `PROXY_SEGREDO` ficam no painel do Cloudflare, nunca no código;
  - o build de produção usa a API e o login de verdade pelo `.env.production`, que é versionado;
  - cada push na `main` publica; passo a passo em `DEPLOY.md`;
  - o domínio é `overnex.app` (o site institucional e o app no mesmo endereço).
- **Site institucional** (mockup `overnex-site-w2_0_0`, 19/11/2026): `/` e `/privacidade`, em `src/screens/site/`, fora dos Providers (`src/app/Raiz.tsx`: sem sessão e sem chamada à API). A entrada do app passou de `/` para `/inicio`. Textos e contato em `conteudo.ts`. Exceção à regra "o front não calcula": o farol interativo da landing projeta o mês a partir de números ilustrativos fixos (`farol.ts`); no app, nada muda. Sem script de analytics (decisão de 19/11/2026): as visitas ficam no painel do Cloudflare, sem exceção na CSP.
- **Login:**
  - é por e-mail e senha, sem Microsoft Entra por enquanto;
  - a LANN cadastra os usuários; ninguém cria conta sozinho;
  - o back usa o Supabase Auth e guarda o refresh token num cookie httpOnly;
  - o contrato está em `src/contracts/auth.ts`;
  - o visual segue o mockup Login M2.0.0. As partes que ficaram de fora estão em "A decidir" no `TODO.md`.
- **Empresa escolhida** (o "cliente" do contrato; decisão de 10/11/2026, no lugar de "um cliente por usuário" e de "Visão geral sem slug"):
  - o slug da URL vai em `?cliente=` de `/api/sessao` e de toda rota `/api/telas/*`, e entra em toda query key;
  - ao entrar (`Inicio`, em `src/app/Guardas.tsx`), a sessão sem empresa decide: quem tem `gestao` (Admin BORD e consultor) vai para `/gestao`, quem tem uma empresa vai direto, quem tem mais de uma escolhe, e quem não tem nenhuma vê o `aviso` da API;
  - o menu só mostra as telas de `telas` da sessão, e tela fora da lista mostra "sem acesso";
  - nos rótulos da tela é "empresa"; no código e nos tipos, "cliente". As **unidades** (lojas, filiais: `empresas` da sessão) são outra coisa.
- **Unidades e bandeja "Negócios"** (decisão de 27/11/2026, mockup M3.1.0):
  - cada unidade (`cfg.empresa` no back) tem setor, segmento, grupo e endereço, e pertence a um cliente: cliente › setor › grupo › unidade. setor e segmento são só da unidade: o cliente não tem setor nem ramo (o "Ramo" saiu em 27/11/2026);
  - o botão "Negócios" e a bandeja aparecem em toda empresa com alguma unidade, mesmo com um negócio só (decisão de 04/12/2026, no lugar de "com um só, fica o chip Unidade"); o chip "Unidade" só fica para a sessão sem `negocios`;
  - a escolha fica na URL e vai em `?unidades=` de toda rota `/api/telas/*`, no lugar de `?empresa=`;
  - os valores da bandeja vêm de `GET /api/negocios`;
  - o menu esconde a tela de um setor sem unidade marcada (`telasPorSetor`);
  - contrato em `src/contracts/negocios.ts`.
- **Gestão (Interno BORD):** rota `/gestao`, só com `gestao: true` na sessão (o Admin BORD e, só para ler as empresas da carteira, o consultor; decisão de 25/11/2026). O que aparece vem de `permissoes` e `abas` da API, nunca do perfil, em arquivo separado do resto do app (`src/screens/gestao/`). Contrato em `src/contracts/gestao.ts`. O Cliente usuário tem acesso por pessoa (decisão de 04/12/2026): na matriz, cada pessoa dele na empresa tem a sua coluna (`acesso.pessoas`); os outros perfis continuam por perfil. Convite de usuário é pela tela (decisão de 13/11/2026, no lugar de "só por comando da BORD"): o botão "Convidar usuário" abre a gaveta de convite, a API põe o pedido numa fila e um job do back manda o e-mail. O comando da BORD continua valendo. Empresa nova também é pela tela ("Nova empresa", na barra lateral): só o nome, que depois se troca pelo "Editar" do cabeçalho da empresa (o slug não muda). Unidade nova a BORD cadastra por SQL (precisa estar ligada aos dados da carga); as que existem se editam na aba "Unidades", só com `permissoes.unidades` (decisão de 27/11/2026). As abas Implantação e Painéis se organizam pelas seções do menu (Comercial, Financeiro, Pessoas, Estoque), com o nível de cada painel numa etiqueta ao lado (Universal Básico, Universal Completo, Módulo Distribuidora; a lista `niveis` vem da API; decisão de 27/11/2026, no lugar das camadas por nível).
- **Inatividade por pessoa:** o tempo vem de `inatividadeSegundos` (entrar, renovar e definir senha); sem ele, 30 min. `VITE_INATIVIDADE_MIN` passa por cima, para teste.
- **Pedidos adiantados** (`src/api/adiantar.ts`):
  - a Visão geral padrão da empresa é pedida assim que a sessão dela diz que está liberada, seja qual for a tela aberta (em "/inicio" não dá para pedir antes: falta o slug);
  - os meses vizinhos são pedidos um por vez, só com a aba visível, e valem 15 min no cache;
  - sair apaga o cache inteiro.

## Git

- **Features:** `feat/<nome>` ou `feature/<nome>`, criadas a partir da `dev`, com PR para a `dev`.
- **Produção:** `release/X.Y.Z` criada a partir da `dev`, com PR para a `main`. Nunca abrir PR `dev` → `main` nem fazer merge direto: a automação (`pr-automacao.yml`) só age em branches `feat/`, `feature/`, `release/` e `hotfix/`.
- **Automação:** ainda depende do GitHub App (`APP_ID` e `APP_PRIVATE_KEY`) e dos rulesets, que não foram configurados. Ver `CONTRIBUTING.md`.

## Lista de tarefas

`TODO.md`, na raiz, é a lista viva do projeto. Sempre que uma tarefa for concluída ou surgirem tarefas novas (TODOs no código, pendências, decisões abertas), atualize o `TODO.md` no mesmo trabalho:

- tarefa concluída sai de "A fazer" ou "Em andamento" e vai para "Concluído", com a data (dd/mm/aaaa);
- tarefa nova entra em "A fazer"; questão que depende do usuário entra em "A decidir";
- atualize a linha "Última atualização";
- cada item aponta o arquivo relacionado quando houver.
