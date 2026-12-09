import { NextResponse } from 'next/server'
import { exigirAlunoAutorizado } from '../../../../lib/autenticacao'
import { getSupabaseAdmin } from '../../../../lib/supabase'

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await exigirAlunoAutorizado()
  if (!auth.ok) return auth.response

  const { id } = await context.params

  try {
    const supabase = getSupabaseAdmin()

    const { data: simulado, error: errSim } = await supabase
      .from('simulados')
      .select('*')
      .eq('id', id)
      .eq('user_id', auth.aluno.userId)
      .single()

    if (errSim || !simulado) {
      return NextResponse.json({ erro: 'Simulado não encontrado.' }, { status: 404 })
    }

    const { data: questoes, error: errQ } = await supabase
      .from('questoes')
      .select(
        'id, ordem, disciplina, topico, enunciado, alternativas, gabarito, explicacao, verificada_ia, resposta_usuario, correta'
      )
      .eq('simulado_id', id)
      .eq('user_id', auth.aluno.userId)
      .order('ordem', { ascending: true })

    if (errQ) throw errQ

    // Enquanto o simulado está em andamento, não expomos gabarito/explicação no JSON
    const concluido = simulado.status === 'concluido'
    const questoesFiltradas = (questoes ?? []).map((q) => ({
      id: q.id,
      ordem: q.ordem,
      disciplina: q.disciplina,
      topico: q.topico,
      enunciado: q.enunciado,
      alternativas: q.alternativas,
      verificada_ia: q.verificada_ia,
      resposta_usuario: q.resposta_usuario,
      correta: q.correta,
      ...(concluido ? { gabarito: q.gabarito, explicacao: q.explicacao } : {}),
    }))

    return NextResponse.json({
      simulado,
      questoes: questoesFiltradas,
    })
  } catch (e) {
    console.error('[api/estudos/simulados/[id] GET]', e)
    return NextResponse.json({ erro: 'Erro ao carregar simulado.' }, { status: 500 })
  }
}
