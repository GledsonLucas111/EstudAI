import { NextResponse } from 'next/server'
import { exigirAlunoAutorizado } from '../../../lib/autenticacao'
import { getSupabaseAdmin } from '../../../lib/supabase'

export async function POST(req: Request) {
  const auth = await exigirAlunoAutorizado()
  if (!auth.ok) return auth.response

  try {
    const body = await req.json().catch(() => null)
    const questaoId = String(body?.questaoId ?? '').trim()
    const motivo = String(body?.motivo ?? '').trim()
    const comentario = String(body?.comentario ?? '').trim()

    if (!questaoId || !motivo) {
      return NextResponse.json({ erro: 'Informe a questão e o motivo do reporte.' }, { status: 400 })
    }

    const supabase = getSupabaseAdmin()
    const { error } = await supabase.from('reportes_questoes').insert({
      questao_id: questaoId,
      user_id: auth.aluno.userId,
      motivo: motivo.slice(0, 120),
      comentario: comentario ? comentario.slice(0, 600) : null,
    })

    if (error) throw error

    return NextResponse.json({ ok: true })
  } catch (e) {
    console.error('[api/estudos/reportar POST]', e)
    return NextResponse.json({ erro: 'Não foi possível registrar o reporte.' }, { status: 500 })
  }
}
