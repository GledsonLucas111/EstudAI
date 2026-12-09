export type ProvedorIA = 'gemini' | 'anthropic' | 'openai-compatible'

export type DisciplinaEdital = {
  nome: string
  topicos: string[]
}

export type ResultadoAnaliseEdital = {
  isEdital: boolean
  motivo?: string
  tituloConcurso: string
  orgao: string
  disciplinas: DisciplinaEdital[]
}

export type LetraAlternativa = 'A' | 'B' | 'C' | 'D' | 'E'

export type AlternativaQuestao = {
  letra: LetraAlternativa
  texto: string
}

export type DificuldadeSimulado = 'facil' | 'medio' | 'dificil' | 'misto'

export type QuestaoGerada = {
  disciplina: string
  topico: string
  enunciado: string
  alternativas: AlternativaQuestao[]
  gabarito: LetraAlternativa
  explicacao: string
  verificadaIA: boolean
}

export type AnexoPdf = {
  base64: string
  mimeType: 'application/pdf'
}

export type RequisicaoIA = {
  sistema: string
  prompt: string
  pdf?: AnexoPdf
  temperatura?: number
}
