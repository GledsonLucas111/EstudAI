// Catálogo de produtos. O preço cobrado SEMPRE vem daqui (servidor),
// nunca do que o navegador envia.
export type Produto = {
  id: string
  nome: string
  descricao: string
  preco: number // em reais
  diasDeAcesso: number | null // null = sem prazo de expiração
}

export const produtos: Produto[] = [
  {
    id: 'acesso-estudai',
    nome: 'Acesso à plataforma EstudAI',
    descricao: 'Plano de estudos, prática por assunto e revisão dirigida para concursos militares.',
    preco: 10,
    diasDeAcesso: null,
  },
]

export const produtoPadrao = produtos[0]

export function produtoPorId(id: unknown): Produto | undefined {
  return produtos.find((p) => p.id === id)
}

export function formatarPreco(valor: number) {
  return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}
