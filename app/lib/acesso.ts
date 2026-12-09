// Dados de acesso do aluno, guardados no publicMetadata do usuário no Clerk.
// Só o servidor consegue escrever nesse campo; o aluno não consegue alterá-lo.
export type MetadadosAluno = {
  acesso?: boolean
  produtoId?: string
  pagamentoId?: string
  acessoAte?: string | null // ISO; null/ausente = sem prazo
  liberadoEm?: string
}

export function temAcesso(m: MetadadosAluno | undefined | null) {
  if (!m?.acesso) return false
  if (m.acessoAte && new Date(m.acessoAte).getTime() < Date.now()) return false
  return true
}
