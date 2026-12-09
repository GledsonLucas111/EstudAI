import { NextResponse } from 'next/server'
import { exigirAlunoAutorizado } from '../../../../../lib/autenticacao'
import { getSupabaseAdmin } from '../../../../../lib/supabase'

const LETRAS = new Set(['A', 'B', 'C', 'D', 'E'])

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await exigirAlunoAutorizado()
  if (!auth.ok) return auth.response

  const { id } = await context.params

  try {
    const body = await req.json().catch(() => null)
    const respostas = (body?.respostas ?? {}) as Record<string, string>
    const tempoTotalSegundos = Math.max(0, Math.round(Number(body?.tempoTotalSegundos ?? 0)))

    const supabase = getSupabaseAdmin()

    const { data: simulado, error: errSim } = await supabase
      .from('simulados')
      .select('id, status')
      .eq('id', id)
      .eq('user_id', auth.aluno.userId)
      .single()

    if (errSim || !simulado) {
      return NextResponse.json({ erro: 'Simulado não encontrado.' }, { status: 404 })
    }

    const { data: questoes, error: errQ } = await supabase
      .from('questoes')
      .select('id, gabarito')
      .eq('simulado_id', id)
      .eq('user_id', auth.aluno.userId)

    if (errQ || !questoes) throw errQ ?? new Error('Questões não encontradas.')

    const agora = new Date().toISOString()
    let acertos = 0
    let erros = 0

    for (const q of questoes) {
      const respRaw = String(respostas[q.id] ?? '').trim().toUpperCase()
      const respostaUsuario = LETRAS.has(respRaw) ? respRaw : null
      const correta = respostaUsuario !== null && respostaUsuario === q.gabarito

      if (correta) acertos += 1
      else erros += 1

      await supabase
        .from('questoes')
        .update({
          resposta_usuario: respostaUsuario,
          correta,
          respondida_em: agora,
        })
        .eq('id', q.id)
        .eq('user_id', auth.aluno.userId)
    }

    const total = questoes.length
    const percentualAcerto = total > 0 ? Number(((acertos / total) * 100).toFixed(2)) : 0

    const { error: errUp } = await supabase
      .from('simulados')
      .update({
        acertos,
        erros,
        percentual_acerto: percentualAcerto,
        tempo_total_segundos: tempoTotalSegundos,
        status: 'concluido',
        concluido_em: agora,
      })
      .eq('id', id)
      .eq('user_id', auth.aluno.userId)

    if (errUp) throw errUp

    return NextResponse.json({
      ok: true,
      acertos,
      erros,
      total,
      percentualAcerto,
      tempoTotalSegundos,
    })
  } catch (e) {
    console.error('[api/estudos/simulados/[id]/finalizar POST]', e)
    return NextResponse.json({ erro: 'Erro ao finalizar simulado.' }, { status: 500 })
  }
}
