import { BarChart3, BookOpen, CalendarDays, ClipboardPenLine, FileUp, RotateCcw } from 'lucide-react'

export type ItemArea = {
  titulo: string
  descricao: string
  icone: typeof BookOpen
  status: 'disponivel' | 'em-preparo'
  href?: string
}

export const materiais: ItemArea[] = [
  {
    titulo: 'Estudar por edital (IA)',
    descricao:
      'Envie o PDF do edital ou cole o conteúdo programático, escolha as matérias e gere questões inéditas com verificação automática.',
    icone: FileUp,
    status: 'disponivel',
    href: '/estudos/praticar',
  },
  {
    titulo: 'Relatório de desempenho',
    descricao:
      'Acompanhe seu total de acertos, percentual por disciplina, tempo de estudo e histórico completo de simulados.',
    icone: BarChart3,
    status: 'disponivel',
    href: '/estudos/relatorios',
  },
  {
    titulo: 'Apostilas',
    descricao: 'Material em texto para consultar online sempre que precisar.',
    icone: BookOpen,
    status: 'em-preparo',
  },
  {
    titulo: 'Plano de estudos',
    descricao: 'Distribua as disciplinas na semana e saiba o que estudar em cada sessão.',
    icone: CalendarDays,
    status: 'em-preparo',
  },
  {
    titulo: 'Revisão dirigida',
    descricao: 'Retome os assuntos que exigem mais atenção antes da prova.',
    icone: RotateCcw,
    status: 'em-preparo',
  },
]

export const situacoesDeSuporte = [
  'Dificuldade para entrar na plataforma',
  'Pagamento feito, mas o acesso não foi liberado',
  'Problemas ao enviar edital ou gerar questões',
  'Dúvidas sobre cobranças e planos',
  'Erros ou atualizações de conteúdo',
]
