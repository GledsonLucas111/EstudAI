import { getSupabaseAdmin, supabaseConfigurado } from './supabase'

export type ResumoDisciplina = {
  disciplina: string
  total: number
  acertos: number
  percentual: number
}

export type ItemHistoricoSimulado = {
  id: string
  titulo: string
  dificuldade: string
  totalQuestoes: number
  acertos: number
  erros: number
  percentualAcerto: number
  tempoTotalSegundos: number
  status: 'em_andamento' | 'concluido'
  iniciadoEm: string
  concluidoEm: string | null
}

export type RelatorioAluno = {
  configurado: boolean
  totalSimuladosConcluidos: number
  totalQuestoesRespondidas: number
  totalAcertos: number
  percentualGeral: number
  tempoTotalSegundos: number
  porDisciplina: ResumoDisciplina[]
  historico: ItemHistoricoSimulado[]
}

export function formatarDuracao(segundos: number): string {
  const s = Math.max(0, Math.round(segundos))
  const horas = Math.floor(s / 3600)
  const mins = Math.floor((s % 3600) / 60)
  const segs = s % 60
  if (horas > 0) return `${horas}h ${String(mins).padStart(2, '0')}m`
  if (mins > 0) return `${mins}m ${String(segs).padStart(2, '0')}s`
  return `${segs}s`
}

export async function obterRelatorioAluno(userId: string): Promise<RelatorioAluno> {
  if (!supabaseConfigurado()) {
    return {
      configurado: false,
      totalSimuladosConcluidos: 0,
      totalQuestoesRespondidas: 0,
      totalAcertos: 0,
      percentualGeral: 0,
      tempoTotalSegundos: 0,
      porDisciplina: [],
      historico: [],
    }
  }

  try {
    const supabase = getSupabaseAdmin()

    const [{ data: simulados, error: errSim }, { data: questoes, error: errQ }] = await Promise.all([
      supabase
        .from('simulados')
        .select(
          'id, titulo, dificuldade, total_questoes, acertos, erros, percentual_acerto, tempo_total_segundos, status, iniciado_em, concluido_em'
        )
        .eq('user_id', userId)
        .order('iniciado_em', { ascending: false })
        .limit(50),
      supabase
        .from('questoes')
        .select('disciplina, correta')
        .eq('user_id', userId)
        .not('correta', 'is', null),
    ])

    if (errSim || errQ) {
      console.error('Erro ao buscar relatório:', errSim || errQ)
      return {
        configurado: true,
        totalSimuladosConcluidos: 0,
        totalQuestoesRespondidas: 0,
        totalAcertos: 0,
        percentualGeral: 0,
        tempoTotalSegundos: 0,
        porDisciplina: [],
        historico: [],
      }
    }

    const listaSimulados = (simulados ?? []).map((s) => ({
      id: s.id as string,
      titulo: s.titulo as string,
      dificuldade: s.dificuldade as string,
      totalQuestoes: Number(s.total_questoes ?? 0),
      acertos: Number(s.acertos ?? 0),
      erros: Number(s.erros ?? 0),
      percentualAcerto: Number(s.percentual_acerto ?? 0),
      tempoTotalSegundos: Number(s.tempo_total_segundos ?? 0),
      status: s.status as 'em_andamento' | 'concluido',
      iniciadoEm: s.iniciado_em as string,
      concluidoEm: (s.concluido_em as string | null) ?? null,
    }))

    const concluidos = listaSimulados.filter((s) => s.status === 'concluido')
    const tempoTotalSegundos = concluidos.reduce((acc, s) => acc + s.tempoTotalSegundos, 0)

    const mapaDisciplinas = new Map<string, { total: number; acertos: number }>()
    let totalQuestoesRespondidas = 0
    let totalAcertos = 0

    for (const q of questoes ?? []) {
      const nome = (q.disciplina as string) || 'Geral'
      const acertou = Boolean(q.correta)
      totalQuestoesRespondidas += 1
      if (acertou) totalAcertos += 1

      const atual = mapaDisciplinas.get(nome) ?? { total: 0, acertos: 0 }
      atual.total += 1
      if (acertou) atual.acertos += 1
      mapaDisciplinas.set(nome, atual)
    }

    const porDisciplina: ResumoDisciplina[] = Array.from(mapaDisciplinas.entries())
      .map(([disciplina, stats]) => ({
        disciplina,
        total: stats.total,
        acertos: stats.acertos,
        percentual: stats.total > 0 ? Math.round((stats.acertos / stats.total) * 100) : 0,
      }))
      .sort((a, b) => a.percentual - b.percentual || b.total - a.total)

    const percentualGeral =
      totalQuestoesRespondidas > 0
        ? Math.round((totalAcertos / totalQuestoesRespondidas) * 100)
        : 0

    return {
      configurado: true,
      totalSimuladosConcluidos: concluidos.length,
      totalQuestoesRespondidas,
      totalAcertos,
      percentualGeral,
      tempoTotalSegundos,
      porDisciplina,
      historico: listaSimulados,
    }
  } catch (err) {
    console.error('Exceção ao carregar relatório:', err)
    return {
      configurado: false,
      totalSimuladosConcluidos: 0,
      totalQuestoesRespondidas: 0,
      totalAcertos: 0,
      percentualGeral: 0,
      tempoTotalSegundos: 0,
      porDisciplina: [],
      historico: [],
    }
  }
}
