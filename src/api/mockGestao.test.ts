import { describe, expect, it } from 'vitest';
import {
  MSG,
  clienteDoBanco,
  criarBancoGestao,
  mudarAcessoDaPessoa,
  mudarAcessoDoPerfil,
  mudarUsuario,
  pedirConvite,
  sessaoDoBanco,
  usuarioDaPersona,
} from './mockGestao';

// O acesso por pessoa do Cliente usuário (decisão de 04/12/2026), como o mock faz o papel da API.
const ADMIN = usuarioDaPersona('admin');
const GERENTE = '0d000000-0000-4000-8000-0000000001a2';
const TV = '0d000000-0000-4000-8000-0000000001a3';
const PRINCIPAL = usuarioDaPersona('cliente');
const telas = (banco: ReturnType<typeof criarBancoGestao>, id: string) =>
  sessaoDoBanco(banco, id, 'demo').telas;

describe('mock da Gestão: acesso por pessoa', () => {
  it('cada pessoa começa com o que o perfil via e muda sem mexer nas outras', () => {
    const banco = criarBancoGestao();
    expect(telas(banco, GERENTE)).toEqual(telas(banco, TV));
    expect(telas(banco, GERENTE)).not.toContain('PES-01');

    mudarAcessoDaPessoa(banco, 'demo', GERENTE, 'PES-01', true);
    expect(telas(banco, GERENTE)).toContain('PES-01');
    expect(telas(banco, TV)).not.toContain('PES-01');

    const matriz = clienteDoBanco(banco, ADMIN, 'demo').acesso;
    expect(matriz.perfis.map((p) => p.id)).not.toContain('cliente_usuario');
    expect(matriz.pessoas?.itens.map((p) => p.id)).toEqual(expect.arrayContaining([GERENTE, TV]));
    expect(matriz.linhas.find((l) => l.codigo === 'PES-01')?.ve[GERENTE]).toBe(true);
  });

  it('recusa o perfil por pessoa na rota do perfil, e pessoa de outro perfil ou fora da empresa na rota da pessoa', () => {
    const banco = criarBancoGestao();
    expect(() => mudarAcessoDoPerfil(banco, 'demo', 'cliente_usuario', 'PES-01', true)).toThrow(
      MSG.porPessoa,
    );
    expect(() => mudarAcessoDaPessoa(banco, 'demo', PRINCIPAL, 'PES-01', true)).toThrow(MSG.semPorPessoa);
    expect(() => mudarAcessoDaPessoa(banco, 'pj', GERENTE, 'PES-01', true)).toThrow(MSG.pessoa);
  });

  it('quem troca de perfil perde as marcas e, ao voltar, e quem é convidado, começa sem painel', () => {
    const banco = criarBancoGestao();
    const como = (perfil: string) => ({
      nome: 'Gerente comercial',
      perfil,
      clientes: ['demo'],
      sessaoMinutos: null,
    });
    mudarUsuario(banco, ADMIN, GERENTE, como('cliente_principal'));
    mudarUsuario(banco, ADMIN, GERENTE, como('cliente_usuario'));
    expect(telas(banco, GERENTE)).toEqual([]);

    const { id } = pedirConvite(banco, {
      email: 'nova@clientedemo.com.br',
      nome: 'Nova',
      perfil: 'cliente_usuario',
      clientes: ['demo'],
      sessaoMinutos: null,
    });
    expect(telas(banco, id)).toEqual([]);
    expect(clienteDoBanco(banco, ADMIN, 'demo').acesso.pessoas?.itens).toContainEqual({
      id,
      nome: 'Nova',
      sub: 'Convite na fila',
    });
  });
});
