import { getSupabaseAdmin } from './supabase'

function lerNumeroEnv(chave: string, padrao: number): number {
  const bruto = process.env[chave]
  if (!bruto) return padrao
  const n = Number(bruto)
  return Number.isFinite(n) && n > 0 ? n : padrao
}

/**
 * Controle central de limites de uso.
 * Para testes, LIMITES_ATIVOS fica desativado por padrão (false).
 * Quando quiser ativar em produção, basta definir LIMITES_ATIVOS=true no .env.local.
 */
export const LIMITES_CONFIG = {
  ativos: process.env.LIMITES_ATIVOS === 'true',
  editaisPorDia: lerNumeroEnv('LIMITE_EDITAIS_DIA', 3),
  questoesPorDia: lerNumeroEnv('LIMITE_QUESTOES_DIA', 40),
  questoesPorSimulado: lerNumeroEnv('LIMITE_QUESTOES_POR_SIMULADO', 20),
  tamanhoMaxPdfMb: lerNumeroEnv('LIMITE_PDF_MB', 20),
} as const

export function validarTamanhoPdf(bytes: number): { ok: boolean; erro?: string } {
  const maxBytes = LIMITES_CONFIG.tamanhoMaxPdfMb * 1024 * 1024
  if (bytes > maxBytes) {
    return {
      ok: false,
      erro: `O arquivo PDF ultrapassa o limite de ${LIMITES_CONFIG.tamanhoMaxPdfMb} MB.`,
    }
  }
  return { ok: true }
}

function inicioDoDiaIso(): string {
  const agora = new Date()
  agora.setHours(0, 0, 0, 0)
  return agora.toISOString()
}

export async function verificarLimiteEditais(userId: string): Promise<{ ok: boolean; erro?: string }> {
  if (!LIMITES_CONFIG.ativos) return { ok: true }

  const supabase = getSupabaseAdmin()
  const { count, error } = await supabase
    .from('editais')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .gte('criado_em', inicioDoDiaIso())

  if (error) {
    console.error('Erro ao verificar limite de editais:', error)
    return { ok: true }
  }

  if ((count ?? 0) >= LIMITES_CONFIG.editaisPorDia) {
    return {
      ok: false,
      erro: `Você atingiu o limite diário de ${LIMITES_CONFIG.editaisPorDia} editais analisados. Tente novamente amanhã.`,
    }
  }

  return { ok: true }
}

export async function verificarLimiteQuestoes(
  userId: string,
  quantidadeSolicitada: number
): Promise<{ ok: boolean; erro?: string }> {
  if (!LIMITES_CONFIG.ativos) return { ok: true }

  if (quantidadeSolicitada > LIMITES_CONFIG.questoesPorSimulado) {
    return {
      ok: false,
      erro: `O limite atual é de até ${LIMITES_CONFIG.questoesPorSimulado} questões por simulado.`,
    }
  }

  const supabase = getSupabaseAdmin()
  const { count, error } = await supabase
    .from('questoes')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .gte('criado_em', inicioDoDiaIso())

  if (error) {
    console.error('Erro ao verificar limite de questões:', error)
    return { ok: true }
  }

  const usadasHoje = count ?? 0
  if (usadasHoje + quantidadeSolicitada > LIMITES_CONFIG.questoesPorDia) {
    const restantes = Math.max(0, LIMITES_CONFIG.questoesPorDia - usadasHoje)
    return {
      ok: false,
      erro:
        restantes > 0
          ? `Você ainda pode gerar ${restantes} questão(ões) hoje (limite diário: ${LIMITES_CONFIG.questoesPorDia}).`
          : `Você atingiu o limite diário de ${LIMITES_CONFIG.questoesPorDia} questões geradas. Tente novamente amanhã.`,
    }
  }

  return { ok: true }
}
