import { currentUser } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'
import { temAcesso, type MetadadosAluno } from './acesso'

export type AlunoAutorizado = {
  userId: string
  email: string
  nome: string
}

/**
 * Valida sessão do Clerk e se o aluno possui acesso ativo (pago).
 * Retorna os dados do aluno ou uma resposta HTTP 401/403 pronta.
 */
export async function exigirAlunoAutorizado(): Promise<
  { ok: true; aluno: AlunoAutorizado } | { ok: false; response: NextResponse }
> {
  const usuario = await currentUser()
  if (!usuario) {
    return {
      ok: false,
      response: NextResponse.json({ erro: 'Faça login para acessar este recurso.' }, { status: 401 }),
    }
  }

  const meta = usuario.publicMetadata as MetadadosAluno
  if (!temAcesso(meta)) {
    return {
      ok: false,
      response: NextResponse.json(
        { erro: 'Seu acesso à plataforma não está ativo.' },
        { status: 403 }
      ),
    }
  }

  return {
    ok: true,
    aluno: {
      userId: usuario.id,
      email: usuario.primaryEmailAddress?.emailAddress ?? '',
      nome: usuario.firstName ?? 'estudante',
    },
  }
}
