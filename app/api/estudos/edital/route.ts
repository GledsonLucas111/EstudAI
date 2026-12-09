import { NextResponse } from 'next/server'
import { analisarEdital } from '../../../lib/ai/edital'
import { exigirAlunoAutorizado } from '../../../lib/autenticacao'
import { validarTamanhoPdf, verificarLimiteEditais } from '../../../lib/limites'
import { getSupabaseAdmin } from '../../../lib/supabase'

export const maxDuration = 60

export async function GET() {
  const auth = await exigirAlunoAutorizado()
  if (!auth.ok) return auth.response

  try {
    const supabase = getSupabaseAdmin()
    const { data, error } = await supabase
      .from('editais')
      .select('id, titulo, orgao, origem, disciplinas, criado_em')
      .eq('user_id', auth.aluno.userId)
      .order('criado_em', { ascending: false })
      .limit(20)

    if (error) throw error
    return NextResponse.json({ editais: data ?? [] })
  } catch (e) {
    console.error('[api/estudos/edital GET]', e)
    return NextResponse.json(
      { erro: e instanceof Error ? e.message : 'Erro ao listar editais.' },
      { status: 500 }
    )
  }
}

export async function POST(req: Request) {
  const auth = await exigirAlunoAutorizado()
  if (!auth.ok) return auth.response

  try {
    const limite = await verificarLimiteEditais(auth.aluno.userId)
    if (!limite.ok) {
      return NextResponse.json({ erro: limite.erro }, { status: 429 })
    }

    const contentType = req.headers.get('content-type') ?? ''
    let analise
    let origem: 'pdf' | 'texto' = 'texto'

    if (contentType.includes('multipart/form-data')) {
      const form = await req.formData()
      const arquivo = form.get('arquivo')

      if (!(arquivo instanceof File)) {
        return NextResponse.json({ erro: 'Envie um arquivo PDF válido.' }, { status: 400 })
      }

      if (arquivo.type !== 'application/pdf' && !arquivo.name.toLowerCase().endsWith('.pdf')) {
        return NextResponse.json({ erro: 'Apenas arquivos no formato PDF são aceitos.' }, { status: 400 })
      }

      const tam = validarTamanhoPdf(arquivo.size)
      if (!tam.ok) {
        return NextResponse.json({ erro: tam.erro }, { status: 400 })
      }

      const buffer = Buffer.from(await arquivo.arrayBuffer())
      origem = 'pdf'
      analise = await analisarEdital({
        tipo: 'pdf',
        base64: buffer.toString('base64'),
        nomeArquivo: arquivo.name,
      })
    } else {
      const body = await req.json().catch(() => null)
      const texto = String(body?.texto ?? '').trim()
      if (texto.length < 30) {
        return NextResponse.json(
          { erro: 'Cole pelo menos um trecho do conteúdo programático (mínimo de 30 caracteres).' },
          { status: 400 }
        )
      }

      origem = 'texto'
      analise = await analisarEdital({ tipo: 'texto', texto })
    }

    if (!analise.isEdital) {
      return NextResponse.json(
        {
          isEdital: false,
          erro:
            analise.motivo ||
            'O arquivo ou texto enviado não parece ser um edital ou conteúdo programático.',
        },
        { status: 422 }
      )
    }

    const supabase = getSupabaseAdmin()
    const { data, error } = await supabase
      .from('editais')
      .insert({
        user_id: auth.aluno.userId,
        titulo: analise.tituloConcurso,
        orgao: analise.orgao || null,
        origem,
        disciplinas: analise.disciplinas,
      })
      .select('id, titulo, orgao, origem, disciplinas, criado_em')
      .single()

    if (error) throw error

    return NextResponse.json({
      isEdital: true,
      edital: data,
    })
  } catch (e) {
    console.error('[api/estudos/edital POST]', e)
    return NextResponse.json(
      { erro: e instanceof Error ? e.message : 'Falha ao analisar o edital.' },
      { status: 500 }
    )
  }
}
