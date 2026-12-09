import { NextResponse } from 'next/server'
import { gerarQuestoesVerificadas } from '../../../lib/ai/questoes'
import type { DificuldadeSimulado, DisciplinaEdital } from '../../../lib/ai/types'
import { exigirAlunoAutorizado } from '../../../lib/autenticacao'
import { verificarLimiteQuestoes } from '../../../lib/limites'
import { getSupabaseAdmin } from '../../../lib/supabase'

export const maxDuration = 60

const DIFICULDADES_VALIDAS: DificuldadeSimulado[] = ['facil', 'medio', 'dificil', 'misto']

export async function POST(req: Request) {
  const auth = await exigirAlunoAutorizado()
  if (!auth.ok) return auth.response

  try {
    const body = await req.json().catch(() => null)
    const editalId = typeof body?.editalId === 'string' ? body.editalId : null
    const titulo = String(body?.titulo ?? '').trim() || 'Simulado personalizado'
    const dificuldadeRaw = String(body?.dificuldade ?? 'medio') as DificuldadeSimulado
    const dificuldade: DificuldadeSimulado = DIFICULDADES_VALIDAS.includes(dificuldadeRaw)
      ? dificuldadeRaw
      : 'medio'
    const quantidade = Math.max(1, Math.min(30, Number(body?.quantidade ?? 5)))

    const disciplinasRaw = Array.isArray(body?.disciplinas) ? body.disciplinas : []
    const disciplinas: DisciplinaEdital[] = disciplinasRaw
      .filter((d: unknown): d is DisciplinaEdital => Boolean(d && typeof (d as DisciplinaEdital).nome === 'string'))
      .map((d: DisciplinaEdital) => ({
        nome: d.nome.trim(),
        topicos: Array.isArray(d.topicos) ? d.topicos.filter((t) => typeof t === 'string') : [],
      }))
      .filter((d: DisciplinaEdital) => d.nome.length > 0)

    if (disciplinas.length === 0) {
      return NextResponse.json({ erro: 'Selecione pelo menos uma disciplina.' }, { status: 400 })
    }

    const limite = await verificarLimiteQuestoes(auth.aluno.userId, quantidade)
    if (!limite.ok) {
      return NextResponse.json({ erro: limite.erro }, { status: 429 })
    }

    const { questoes, descartadasNaVerificacao } = await gerarQuestoesVerificadas({
      tituloConcurso: titulo,
      disciplinas,
      quantidade,
      dificuldade,
    })

    if (questoes.length === 0) {
      return NextResponse.json(
        {
          erro: 'A IA não conseguiu validar questões suficientes neste momento. Tente novamente.',
        },
        { status: 502 }
      )
    }

    const supabase = getSupabaseAdmin()

    const { data: simulado, error: errSim } = await supabase
      .from('simulados')
      .insert({
        user_id: auth.aluno.userId,
        edital_id: editalId,
        titulo,
        disciplinas_selecionadas: disciplinas.map((d) => d.nome),
        dificuldade,
        total_questoes: questoes.length,
        status: 'em_andamento',
      })
      .select('id')
      .single()

    if (errSim || !simulado) throw errSim ?? new Error('Erro ao criar simulado.')

    const linhasQuestoes = questoes.map((q, idx) => ({
      simulado_id: simulado.id,
      user_id: auth.aluno.userId,
      ordem: idx + 1,
      disciplina: q.disciplina,
      topico: q.topico,
      enunciado: q.enunciado,
      alternativas: q.alternativas,
      gabarito: q.gabarito,
      explicacao: q.explicacao,
      verificada_ia: q.verificadaIA,
    }))

    const { error: errQ } = await supabase.from('questoes').insert(linhasQuestoes)
    if (errQ) throw errQ

    return NextResponse.json({
      simuladoId: simulado.id,
      totalGeradas: questoes.length,
      descartadasNaVerificacao,
    })
  } catch (e) {
    console.error('[api/estudos/simulados POST]', e)
    return NextResponse.json(
      { erro: e instanceof Error ? e.message : 'Erro ao gerar simulado.' },
      { status: 500 }
    )
  }
}
