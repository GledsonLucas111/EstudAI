'use client'

import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Clock,
  Flag,
  Loader2,
  RotateCcw,
  ShieldCheck,
  XCircle,
} from 'lucide-react'
import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import type { AlternativaQuestao } from '../../../lib/ai/types'

type QuestaoItem = {
  id: string
  ordem: number
  disciplina: string
  topico: string | null
  enunciado: string
  alternativas: AlternativaQuestao[]
  verificada_ia: boolean
  resposta_usuario: string | null
  correta: boolean | null
  gabarito?: string
  explicacao?: string
}

type SimuladoDados = {
  id: string
  titulo: string
  dificuldade: string
  total_questoes: number
  acertos: number
  erros: number
  percentual_acerto: number
  tempo_total_segundos: number
  status: 'em_andamento' | 'concluido'
}

function formatarCronometro(segundos: number) {
  const m = Math.floor(segundos / 60)
  const s = segundos % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export default function SimuladoClient({ simuladoId }: { simuladoId: string }) {
  const [simulado, setSimulado] = useState<SimuladoDados | null>(null)
  const [questoes, setQuestoes] = useState<QuestaoItem[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')

  const [respostas, setRespostas] = useState<Record<string, string>>({})
  const [segundos, setSegundos] = useState(0)
  const [finalizando, setFinalizando] = useState(false)

  const [reporteAbertoId, setReporteAbertoId] = useState<string | null>(null)
  const [reporteMotivo, setReporteMotivo] = useState('Gabarito incorreto')
  const [reporteComentario, setReporteComentario] = useState('')
  const [reportesEnviados, setReportesEnviados] = useState<Set<string>>(new Set())

  async function carregarSimulado() {
    setCarregando(true)
    setErro('')
    try {
      const res = await fetch(`/api/estudos/simulados/${simuladoId}`)
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.erro ?? 'Não foi possível carregar o simulado.')

      setSimulado(data.simulado)
      setQuestoes(data.questoes ?? [])

      const iniciais: Record<string, string> = {}
      for (const q of data.questoes ?? []) {
        if (q.resposta_usuario) iniciais[q.id] = q.resposta_usuario
      }
      setRespostas(iniciais)
      if (data.simulado?.tempo_total_segundos) {
        setSegundos(Number(data.simulado.tempo_total_segundos))
      }
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Erro ao carregar simulado.')
    } finally {
      setCarregando(false)
    }
  }

  useEffect(() => {
    carregarSimulado()
  }, [simuladoId])

  useEffect(() => {
    if (!simulado || simulado.status === 'concluido') return
    const timer = setInterval(() => setSegundos((s) => s + 1), 1000)
    return () => clearInterval(timer)
  }, [simulado])

  const respondidasCount = useMemo(
    () => questoes.filter((q) => Boolean(respostas[q.id])).length,
    [questoes, respostas]
  )

  const resumoPorDisciplina = useMemo(() => {
    if (simulado?.status !== 'concluido') return []
    const mapa = new Map<string, { total: number; acertos: number }>()
    for (const q of questoes) {
      const atual = mapa.get(q.disciplina) ?? { total: 0, acertos: 0 }
      atual.total += 1
      if (q.correta) atual.acertos += 1
      mapa.set(q.disciplina, atual)
    }
    return Array.from(mapa.entries()).map(([disciplina, stats]) => ({
      disciplina,
      total: stats.total,
      acertos: stats.acertos,
      percentual: stats.total > 0 ? Math.round((stats.acertos / stats.total) * 100) : 0,
    }))
  }, [simulado, questoes])

  async function finalizarSimulado() {
    setFinalizando(true)
    setErro('')
    try {
      const res = await fetch(`/api/estudos/simulados/${simuladoId}/finalizar`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          respostas,
          tempoTotalSegundos: segundos,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.erro ?? 'Erro ao finalizar simulado.')
      await carregarSimulado()
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Erro ao finalizar simulado.')
    } finally {
      setFinalizando(false)
    }
  }

  async function enviarReporte(questaoId: string) {
    try {
      const res = await fetch('/api/estudos/reportar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questaoId,
          motivo: reporteMotivo,
          comentario: reporteComentario,
        }),
      })
      if (res.ok) {
        setReportesEnviados((prev) => new Set(prev).add(questaoId))
        setReporteAbertoId(null)
        setReporteComentario('')
      }
    } catch {
      // silencioso
    }
  }

  if (carregando) {
    return (
      <section className="wrap py-20 text-center">
        <Loader2 size={28} className="mx-auto animate-spin text-[#274c35]" />
        <p className="muted mt-3">Carregando simulado…</p>
      </section>
    )
  }

  if (erro || !simulado) {
    return (
      <section className="wrap py-16">
        <div className="rounded-xl bg-[#fbe9e7] p-6 text-[#8a2b1d]">
          <p className="font-bold">{erro || 'Simulado não encontrado.'}</p>
          <Link href="/estudos/praticar" className="mt-4 inline-block underline">
            Voltar para gerar novo simulado
          </Link>
        </div>
      </section>
    )
  }

  const concluido = simulado.status === 'concluido'

  return (
    <section className="wrap py-10 pb-20">
      {/* Cabeçalho do simulado */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#19251e] p-6 text-white">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#d0f66a]">
            {concluido ? 'SIMULADO CONCLUÍDO' : 'SIMULADO EM ANDAMENTO'}
          </p>
          <h1 className="!my-1 !text-3xl text-white">{simulado.titulo}</h1>
          <p className="text-xs text-[#ccd3ca]">
            Questões geradas por IA com dupla verificação de gabarito · {questoes.length} questão(ões)
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div className="rounded-xl bg-[#26352b] px-4 py-2.5 text-center">
            <span className="flex items-center justify-center gap-1.5 text-xs text-[#c3d1b8]">
              <Clock size={14} aria-hidden="true" /> Tempo
            </span>
            <strong className="font-mono text-xl text-[#d0f66a]">
              {formatarCronometro(segundos)}
            </strong>
          </div>
          {!concluido && (
            <div className="rounded-xl bg-[#26352b] px-4 py-2.5 text-center">
              <span className="block text-xs text-[#c3d1b8]">Respondidas</span>
              <strong className="font-mono text-xl text-white">
                {respondidasCount}/{questoes.length}
              </strong>
            </div>
          )}
        </div>
      </div>

      {/* Resultado quando concluído */}
      {concluido && (
        <div className="mt-6 rounded-2xl border border-[#274c35] bg-[#f4f8ee] p-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <p className="text-xs font-semibold uppercase text-[#505c52]">Acertos / Total</p>
              <p className="mt-1 text-3xl font-bold text-[#121b15]">
                {simulado.acertos} / {simulado.total_questoes}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase text-[#505c52]">Aproveitamento</p>
              <p className="mt-1 text-3xl font-bold text-[#274c35]">
                {Math.round(Number(simulado.percentual_acerto))}%
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase text-[#505c52]">Tempo gasto</p>
              <p className="mt-1 text-3xl font-bold text-[#121b15]">
                {formatarCronometro(simulado.tempo_total_segundos)}
              </p>
            </div>
          </div>

          {resumoPorDisciplina.length > 0 && (
            <div className="mt-6 border-t border-[#d7decf] pt-4">
              <h2 className="text-sm font-bold uppercase tracking-wider text-[#505c52]">
                Desempenho por disciplina
              </h2>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {resumoPorDisciplina.map((d) => (
                  <div key={d.disciplina} className="rounded-xl bg-white p-3.5 border border-[#d7decf]">
                    <div className="flex justify-between text-sm font-semibold">
                      <span>{d.disciplina}</span>
                      <span>
                        {d.acertos}/{d.total} ({d.percentual}%)
                      </span>
                    </div>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#e5efd6]">
                      <div
                        className="h-full bg-[#274c35]"
                        style={{ width: `${d.percentual}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/estudos/praticar" className="primary !mt-0">
              <RotateCcw size={16} aria-hidden="true" />
              Gerar novo simulado
            </Link>
            <Link
              href="/estudos/relatorios"
              className="outlineBtn !border-[#7c8979] !text-[#121b15] inline-flex items-center gap-2 !py-3"
            >
              <BarChart3 size={16} aria-hidden="true" />
              Ver relatório geral
            </Link>
          </div>
        </div>
      )}

      {/* Lista de questões */}
      <div className="mt-8 grid gap-6">
        {questoes.map((q) => {
          const marcada = respostas[q.id] ?? ''
          return (
            <article
              key={q.id}
              className="rounded-2xl border border-[#c8d0c4] bg-white p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#ecefe9] pb-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-[#19251e] px-2.5 py-1 text-xs font-bold text-[#d0f66a]">
                    Questão {q.ordem}
                  </span>
                  <span className="rounded-md bg-[#e5efd6] px-2.5 py-1 text-xs font-semibold text-[#274c35]">
                    {q.disciplina}
                  </span>
                  {q.topico && q.topico !== q.disciplina && (
                    <span className="text-xs text-[#505c52]">{q.topico}</span>
                  )}
                </div>
                {q.verificada_ia && (
                  <span
                    className="inline-flex items-center gap-1 text-xs text-[#365634]"
                    title="Gabarito conferido por uma segunda verificação independente da IA"
                  >
                    <ShieldCheck size={14} aria-hidden="true" />
                    Verificada por IA
                  </span>
                )}
              </div>

              <p className="mt-4 whitespace-pre-line text-base leading-relaxed text-[#121b15]">
                {q.enunciado}
              </p>

              <div className="mt-5 grid gap-2.5">
                {q.alternativas.map((alt) => {
                  const estaMarcada = marcada === alt.letra
                  const ehGabarito = concluido && q.gabarito === alt.letra
                  const errouEsta = concluido && estaMarcada && q.gabarito !== alt.letra

                  let estilo = 'border-[#d7decf] bg-white hover:border-[#8aa74c]'
                  if (!concluido && estaMarcada) {
                    estilo = 'border-[#274c35] bg-[#e5efd6]'
                  } else if (ehGabarito) {
                    estilo = 'border-[#274c35] bg-[#e5efd6]'
                  } else if (errouEsta) {
                    estilo = 'border-[#b93829] bg-[#fbe9e7]'
                  }

                  return (
                    <button
                      key={alt.letra}
                      type="button"
                      disabled={concluido}
                      onClick={() => setRespostas((prev) => ({ ...prev, [q.id]: alt.letra }))}
                      className={`flex w-full items-start gap-3 rounded-xl border p-3.5 text-left text-sm transition ${estilo}`}
                    >
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[#7c8979] text-xs font-bold">
                        {alt.letra}
                      </span>
                      <span className="flex-1 leading-relaxed text-[#121b15]">{alt.texto}</span>
                      {ehGabarito && <CheckCircle2 size={18} className="shrink-0 text-[#274c35]" />}
                      {errouEsta && <XCircle size={18} className="shrink-0 text-[#b93829]" />}
                    </button>
                  )
                })}
              </div>

              {/* Explicação após finalizar */}
              {concluido && q.explicacao && (
                <div className="mt-5 rounded-xl bg-[#f8faf5] p-4 text-sm border border-[#d7decf]">
                  <p className="font-bold text-[#274c35]">
                    Gabarito: {q.gabarito} ·{' '}
                    {q.correta ? 'Você acertou!' : `Sua resposta: ${q.resposta_usuario ?? 'Em branco'}`}
                  </p>
                  <p className="muted mt-1.5 leading-relaxed">{q.explicacao}</p>
                </div>
              )}

              {/* Botão reportar erro */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#ecefe9] pt-3">
                <span className="text-xs text-[#6f7b71]">Questão original gerada por IA.</span>
                {reportesEnviados.has(q.id) ? (
                  <span className="text-xs font-semibold text-[#365634]">
                    Erro reportado. Obrigado pelo aviso!
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setReporteAbertoId(reporteAbertoId === q.id ? null : q.id)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#505c52] hover:text-[#8a2b1d]"
                  >
                    <Flag size={13} aria-hidden="true" />
                    Reportar erro nesta questão
                  </button>
                )}
              </div>

              {reporteAbertoId === q.id && (
                <div className="mt-3 rounded-xl border border-[#d7decf] bg-[#fbfcf7] p-4 text-sm">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <select
                      value={reporteMotivo}
                      onChange={(e) => setReporteMotivo(e.target.value)}
                      className="rounded-lg border border-[#aab5a8] bg-white px-3 py-2 text-xs"
                    >
                      <option value="Gabarito incorreto">Gabarito incorreto</option>
                      <option value="Enunciado ambíguo ou confuso">Enunciado ambíguo ou confuso</option>
                      <option value="Fora do edital selecionado">Fora do edital selecionado</option>
                      <option value="Outro erro">Outro erro</option>
                    </select>
                    <input
                      type="text"
                      value={reporteComentario}
                      onChange={(e) => setReporteComentario(e.target.value)}
                      placeholder="Detalhe opcional…"
                      className="rounded-lg border border-[#aab5a8] bg-white px-3 py-2 text-xs"
                    />
                  </div>
                  <div className="mt-3 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setReporteAbertoId(null)}
                      className="text-xs text-[#505c52] underline"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      onClick={() => enviarReporte(q.id)}
                      className="rounded-md bg-[#19251e] px-3 py-1.5 text-xs font-semibold text-[#d0f66a]"
                    >
                      Enviar reporte
                    </button>
                  </div>
                </div>
              )}
            </article>
          )
        })}
      </div>

      {/* Barra de finalização */}
      {!concluido && (
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#274c35] bg-[#fbfcf7] p-6">
          <div className="flex items-center gap-2 text-sm text-[#505c52]">
            {respondidasCount < questoes.length && (
              <AlertTriangle size={16} className="text-[#8a6d1d]" aria-hidden="true" />
            )}
            <span>
              Você respondeu <strong>{respondidasCount}</strong> de{' '}
              <strong>{questoes.length}</strong> questões.
            </span>
          </div>
          <button
            type="button"
            disabled={finalizando}
            onClick={finalizarSimulado}
            className="primary !mt-0 justify-center disabled:opacity-60"
          >
            {finalizando ? (
              <>
                <Loader2 size={18} className="animate-spin" aria-hidden="true" />
                Corrigindo simulado…
              </>
            ) : (
              'Finalizar e ver resultado'
            )}
          </button>
        </div>
      )}
    </section>
  )
}
