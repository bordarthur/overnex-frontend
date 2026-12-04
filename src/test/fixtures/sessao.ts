import { criarBancoGestao, sessaoDoBanco, usuarioDaPersona } from '../../api/mockGestao';
import type { SessaoPayload } from '../../contracts/sessao';

/**
 * Sessão fictícia do usuário de desenvolvimento, que tem uma empresa só (a das fixtures), a mesma que o
 * mock devolve. Fica aqui, e não no mockClient, porque montá-la ao carregar o módulo levava o banco da
 * Gestão inteiro para o build de produção.
 */
export const fixtureSessao: SessaoPayload = sessaoDoBanco(criarBancoGestao(), usuarioDaPersona('cliente'));
