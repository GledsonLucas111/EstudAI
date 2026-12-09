'use client'

import {
  AlertTriangle,
  ArrowRight,
  CheckSquare,
  FileText,
  FileUp,
  History,
  Loader2,
  Plus,
  Sparkles,
  Square,
  Trash2,
} from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useState, type FormEvent } from 'react'
import type { DificuldadeSimulado, DisciplinaEdital } from '../../lib/ai/types'

type EditalSalvo = {
  id: string
  titulo: string
  orgao: string | null
  origem: 'pdf' | 'texto'
  disciplinas: DisciplinaEdital[]
  criado_em: string
}

export default function PraticarClient() {
  const router = useRouter()

  const [aba, setAba] = useState<'pdf' | 'texto'>('pdf')
  const [arquivoPdf, setArquivoPdf] = useState<File | null>(null)
  const [textoEdital, setTextoEdital] = useState('')
  const [analisando, setAnalisando] = useState(false)
  const [erroAnalise, setErroAnalise] = useState('')

  const [editaisAnteriores, setEditaisAnteriores] = useState<EditalSalvo[]>([])
  const [editalAtivo, setEditalAtivo] = useState<EditalSalvo | null>(null)
  const [disciplinasEditaveis, setDisciplinasEditaveis] = useState<DisciplinaEdital[]>([])
  const [selecionadas, setSelecionadas] = useState<Set<string>>(new Set())
  const [novaDisciplina, setNovaDisciplina] = useState('')

  const [quantidade, setQuantidade] = useState<number>(5)
  const [dificuldade, setDificuldade] = useState<DificuldadeSimulado>('medio')
  const [gerando, setGerando] = useState(false)
  const [erroGeracao, setErroGeracao] = useState('')

  useEffect(() => {
    fetch('/api/estudos/edital')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.editais) setEditaisAnteriores(data.editais)
      })
      .catch(() => {})
  }, [])

  function carregarEdital(edital: EditalSalvo) {
    setEditalAtivo(edital)
    const lista = Array.isArray(edital.disciplinas) ? edital.disciplinas : []
    setDisciplinasEditaveis(lista)
    setSelecionadas(new Set(lista.map((d) => d.nome)))
    setErroGeracao('')
  }

  async function enviarEdital(e: FormEvent) {
    e.preventDefault()
    setErroAnalise('')
    setAnalisando(true)

    try {
      let res: Response
      if (aba === 'pdf') {
        if (!arquivoPdf) {
          throw new Error('Selecione um arquivo PDF do edital antes de enviar.')
        }
        const form = new FormData()
        form.append('arquivo', arquivoPdf)
        res = await fetch('/api/estudos/edital', { method: 'POST', body: form })
      } else {
        if (textoEdital.trim().length < 30) {
          throw new Error('Cole pelo menos um trecho do conteúdo programático (mínimo 30 caracteres).')
        }
        res = await fetch('/api/estudos/edital', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ texto: textoEdital }),
        })
      }

      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(data.erro ?? 'Não foi possível analisar o edital.')
      }

      if (data.edital) {
        carregarEdital(data.edital)
        setEditaisAnteriores((prev) => [data.edital, ...prev.filter((item) => item.id !== data.edital.id)])
      }
    } catch (err) {
      setErroAnalise(err instanceof Error ? err.message : 'Erro ao analisar o edital.')
    } finally {
      setAnalisando(false)
    }
  }

  function alternarDisciplina(nome: string) {
    setSelecionadas((prev) => {
      const novo = new Set(prev)
      if (novo.has(nome)) novo.delete(nome)
      else novo.add(nome)
      return novo
    })
  }

  function adicionarDisciplinaManual() {
    const limpo = novaDisciplina.trim()
    if (!limpo) return
    if (disciplinasEditaveis.some((d) => d.nome.toLowerCase() === limpo.toLowerCase())) {
      setNovaDisciplina('')
      return
    }
    setDisciplinasEditaveis((prev) => [...prev, { nome: limpo, topicos: [] }])
    setSelecionadas((prev) => new Set(prev).add(limpo))
    setNovaDisciplina('')
  }

  function removerDisciplina(nome: string) {
    setDisciplinasEditaveis((prev) => prev.filter((d) => d.nome !== nome))
    setSelecionadas((prev) => {
      const novo = new Set(prev)
      novo.delete(nome)
      return novo
    })
  }

  async function gerarSimulado() {
    if (!editalAtivo) return
    setErroGeracao('')

    const escolhidas = disciplinasEditaveis.filter((d) => selecionadas.has(d.nome))
    if (escolhidas.length === 0) {
      setErroGeracao('Selecione pelo menos uma disciplina para gerar as questões.')
      return
    }

    setGerando(true)
    try {
      const res = await fetch('/api/estudos/simulados', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          editalId: editalAtivo.id,
          titulo: editalAtivo.titulo,
          disciplinas: escolhidas,
          quantidade,
          dificuldade,
        }),
      })

      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data.simuladoId) {
        throw new Error(data.erro ?? 'Não foi possível gerar o simulado.')
      }

      router.push(`/estudos/simulado/${data.simuladoId}`)
    } catch (err) {
      setErroGeracao(err instanceof Error ? err.message : 'Erro ao gerar questões.')
      setGerando(false)
    }
  }

  return (
    <section className="wrap py-12">
      <p className="kicker">
        <i /> ESTUDO DIRIGIDO POR IA
      </p>
      <h1 className="!text-4xl sm:!text-5xl">Envie seu edital e gere questões</h1>
      <p className="muted max-w-2xl text-base">
        A IA valida se o conteúdo enviado é um edital ou conteúdo programático, extrai as disciplinas e gera questões inéditas com dupla verificação de gabarito.
      </p>

      {/* Passo 1: Enviar PDF ou Colar Texto */}
      <div className="mt-8 grid gap-8 lg:grid-cols-[1.4fr_1fr]">
        <div className="rounded-2xl border border-[#c8d0c4] bg-white p-6 sm:p-8">
          <div className="flex flex-wrap gap-2 border-b border-[#e2e7de] pb-4">
            <button
              type="button"
              onClick={() => {
                setAba('pdf')
                setErroAnalise('')
              }}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
                aba === 'pdf'
                  ? 'bg-[#19251e] text-[#d0f66a]'
                  : 'border border-[#c8d0c4] text-[#121b15]'
              }`}
            >
              <FileUp size={16} aria-hidden="true" />
              Enviar PDF do edital
            </button>
            <button
              type="button"
              onClick={() => {
                setAba('texto')
                setErroAnalise('')
              }}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
                aba === 'texto'
                  ? 'bg-[#19251e] text-[#d0f66a]'
                  : 'border border-[#c8d0c4] text-[#121b15]'
              }`}
            >
              <FileText size={16} aria-hidden="true" />
              Colar conteúdo programático
            </button>
          </div>

          <form onSubmit={enviarEdital} className="mt-6 grid gap-5">
            {aba === 'pdf' ? (
              <label className="block">
                <span className="text-sm font-semibold">Arquivo PDF do edital</span>
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={(e) => setArquivoPdf(e.target.files?.[0] ?? null)}
                  className="mt-2 block w-full cursor-pointer rounded-lg border border-dashed border-[#8a9984] bg-[#f8faf5] p-5 text-sm file:mr-4 file:rounded-md file:border-0 file:bg-[#19251e] file:px-4 file:py-2 file:text-sm file:font-semibold file:text-[#d0f66a]"
                />
                <small className="mt-2 block text-[#505c52]">
                  Envie o PDF oficial do concurso (ex.: EEAR, EsPCEx, AFA, Escola Naval, PM, Bombeiros).
                </small>
              </label>
            ) : (
              <label className="block">
                <span className="text-sm font-semibold">Trecho do edital ou lista de matérias</span>
                <textarea
                  rows={8}
                  value={textoEdital}
                  onChange={(e) => setTextoEdital(e.target.value)}
                  placeholder="Cole aqui o conteúdo programático do seu edital (ex.: Língua Portuguesa: interpretação de texto, concordância... Matemática: funções, geometria...)"
                  className="mt-2 block w-full rounded-lg border border-[#aab5a8] bg-white p-4 text-sm leading-relaxed"
                />
              </label>
            )}

            {erroAnalise && (
              <div role="alert" className="flex items-start gap-3 rounded-lg bg-[#fbe9e7] p-4 text-sm text-[#8a2b1d]">
                <AlertTriangle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
                <span>{erroAnalise}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={analisando}
              className="primary !mt-0 justify-center disabled:opacity-60"
            >
              {analisando ? (
                <>
                  <Loader2 size={18} className="animate-spin" aria-hidden="true" />
                  Analisando edital com IA…
                </>
              ) : (
                <>
                  <Sparkles size={18} aria-hidden="true" />
                  Analisar edital e extrair matérias
                </>
              )}
            </button>
          </form>
        </div>

        {/* Editais já enviados anteriormente */}
        <aside className="rounded-2xl border border-[#d7decf] bg-[#fbfcf7] p-6">
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <History size={18} aria-hidden="true" />
            Seus editais salvos
          </h2>
          {editaisAnteriores.length === 0 ? (
            <p className="muted mt-3 text-sm">
              Os editais que você enviar ficam salvos aqui para gerar novos simulados sem precisar subir o arquivo de novo.
            </p>
          ) : (
            <ul className="mt-4 grid gap-3">
              {editaisAnteriores.map((ed) => (
                <li key={ed.id}>
                  <button
                    type="button"
                    onClick={() => carregarEdital(ed)}
                    className={`w-full rounded-xl border p-3.5 text-left transition ${
                      editalAtivo?.id === ed.id
                        ? 'border-[#274c35] bg-[#e5efd6]'
                        : 'border-[#d7decf] bg-white hover:border-[#8aa74c]'
                    }`}
                  >
                    <strong className="block text-sm text-[#121b15]">{ed.titulo}</strong>
                    <span className="mt-1 block text-xs text-[#505c52]">
                      {Array.isArray(ed.disciplinas) ? ed.disciplinas.length : 0} disciplina(s) ·{' '}
                      {new Date(ed.criado_em).toLocaleDateString('pt-BR')}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>

      {/* Passo 2: Conferir matérias e configurar simulado */}
      {editalAtivo && (
        <div className="mt-10 rounded-2xl border border-[#274c35] bg-white p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#e2e7de] pb-5">
            <div>
              <span className="rounded-full bg-[#e5efd6] px-3 py-1 text-xs font-bold text-[#274c35]">
                EDITAL VALIDADO
              </span>
              <h2 className="mt-2 text-2xl font-bold">{editalAtivo.titulo}</h2>
              {editalAtivo.orgao && <p className="muted text-sm">{editalAtivo.orgao}</p>}
            </div>
            <p className="text-sm text-[#505c52]">
              Confira a lista abaixo e selecione as disciplinas para o simulado.
            </p>
          </div>

          {/* Lista de disciplinas */}
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {disciplinasEditaveis.map((disc) => {
              const marcada = selecionadas.has(disc.nome)
              return (
                <div
                  key={disc.nome}
                  className={`flex items-start gap-3 rounded-xl border p-4 transition ${
                    marcada ? 'border-[#274c35] bg-[#f4f8ee]' : 'border-[#d7decf] bg-white'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => alternarDisciplina(disc.nome)}
                    className="mt-0.5 text-[#274c35]"
                    aria-label={`Selecionar ${disc.nome}`}
                  >
                    {marcada ? <CheckSquare size={20} /> : <Square size={20} />}
                  </button>
                  <div className="min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => alternarDisciplina(disc.nome)}
                      className="text-left font-bold text-[#121b15]"
                    >
                      {disc.nome}
                    </button>
                    {disc.topicos.length > 0 && (
                      <p className="muted mt-1 line-clamp-2 text-xs">
                        {disc.topicos.slice(0, 6).join(' · ')}
                        {disc.topicos.length > 6 ? '…' : ''}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => removerDisciplina(disc.nome)}
                    className="text-[#7c8979] hover:text-[#8a2b1d]"
                    title="Remover disciplina"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              )
            })}
          </div>

          {/* Adicionar disciplina manualmente */}
          <div className="mt-4 flex flex-wrap gap-2">
            <input
              type="text"
              value={novaDisciplina}
              onChange={(e) => setNovaDisciplina(e.target.value)}
              placeholder="Faltou alguma matéria? Adicione aqui…"
              className="min-w-[240px] flex-1 rounded-lg border border-[#aab5a8] px-3.5 py-2 text-sm"
            />
            <button
              type="button"
              onClick={adicionarDisciplinaManual}
              className="outlineBtn !border-[#7c8979] !text-[#121b15] inline-flex items-center gap-1.5 text-sm font-semibold"
            >
              <Plus size={16} aria-hidden="true" />
              Adicionar matéria
            </button>
          </div>

          {/* Configurações do simulado */}
          <div className="mt-8 grid gap-6 border-t border-[#e2e7de] pt-6 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-semibold" htmlFor="qtd-questoes">
                Quantidade de questões
              </label>
              <div className="mt-2 flex flex-wrap gap-2">
                {[5, 10, 15, 20].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setQuantidade(n)}
                    className={`rounded-lg px-4 py-2 text-sm font-semibold ${
                      quantidade === n
                        ? 'bg-[#19251e] text-[#d0f66a]'
                        : 'border border-[#c8d0c4] bg-white text-[#121b15]'
                    }`}
                  >
                    {n} questões
                  </button>
                ))}
                <input
                  id="qtd-questoes"
                  type="number"
                  min={1}
                  max={30}
                  value={quantidade}
                  onChange={(e) => setQuantidade(Math.max(1, Math.min(30, Number(e.target.value) || 1)))}
                  className="w-20 rounded-lg border border-[#aab5a8] px-3 py-2 text-sm"
                  aria-label="Quantidade personalizada"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold" htmlFor="dificuldade">
                Nível de dificuldade
              </label>
              <select
                id="dificuldade"
                value={dificuldade}
                onChange={(e) => setDificuldade(e.target.value as DificuldadeSimulado)}
                className="mt-2 block w-full rounded-lg border border-[#aab5a8] bg-white px-4 py-2.5 text-sm"
              >
                <option value="facil">Fácil (base e fixação)</option>
                <option value="medio">Médio (padrão de prova)</option>
                <option value="dificil">Difícil (nível avançado)</option>
                <option value="misto">Misto (fácil, médio e difícil)</option>
              </select>
            </div>
          </div>

          {erroGeracao && (
            <div role="alert" className="mt-5 flex items-start gap-3 rounded-lg bg-[#fbe9e7] p-4 text-sm text-[#8a2b1d]">
              <AlertTriangle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>{erroGeracao}</span>
            </div>
          )}

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
            <p className="text-xs text-[#505c52]">
              As questões são geradas por IA e passam por uma segunda verificação independente de gabarito antes de aparecerem para você.
            </p>
            <button
              type="button"
              onClick={gerarSimulado}
              disabled={gerando}
              className="primary !mt-0 justify-center disabled:opacity-60"
            >
              {gerando ? (
                <>
                  <Loader2 size={18} className="animate-spin" aria-hidden="true" />
                  Gerando e verificando questões…
                </>
              ) : (
                <>
                  Gerar simulado e responder
                  <ArrowRight size={18} aria-hidden="true" />
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </section>
  )
}
