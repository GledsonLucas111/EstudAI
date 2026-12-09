import { NextResponse } from 'next/server'
import { exigirAlunoAutorizado } from '../../../lib/autenticacao'
import { obterRelatorioAluno } from '../../../lib/relatorios'

export async function GET() {
  const auth = await exigirAlunoAutorizado()
  if (!auth.ok) return auth.response

  const relatorio = await obterRelatorioAluno(auth.aluno.userId)
  return NextResponse.json(relatorio)
}
