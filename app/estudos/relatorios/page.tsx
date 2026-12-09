import { UserButton } from '@clerk/nextjs'
import { currentUser } from '@clerk/nextjs/server'
import { ArrowLeft, ArrowRight, CheckCircle2, Clock, FileUp, Trophy } from 'lucide-react'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import SocialLinks from '../../SocialLinks'
import Topo from '../../Topo'
import { temAcesso, type MetadadosAluno } from '../../lib/acesso'
import { formatarDuracao, obterRelatorioAluno } from '../../lib/relatorios'

export const metadata = { title: 'Relatório de desempenho | EstudAI' }

export default async function RelatoriosPage() {
  const usuario = await currentUser()
  if (!usuario) redirect('/entrar')

  const meta = usuario.publicMetadata as MetadadosAluno
  if (!temAcesso(meta)) redirect('/estudos')

  const relatorio = await obterRelatorioAluno(usuario.id)

  return (
    <main className="min-h-screen flex flex-col">
      <Topo>
        <Link href="/estudos" className="outlineBtn inline-flex items-center gap-2">
          <ArrowLeft size={16} aria-hidden="true" />
          Área do estudante
        </Link>
        <UserButton />
      </Topo>

      <div className="flex-1">
        <section className="wrap py-12">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="kicker"><i /> DESEMPENHO</p>
              <h1 className="!text-4xl sm:!text-5xl">Seu relatório de estudos</h1>
            </div>
            <Link href="/estudos/praticar" className="primary !mt-0">
              <FileUp size={18} aria-hidden="true" />
              Novo simulado
            </Link>
          </div>

          {!relatorio.configurado ? (
            <div className="mt-8 rounded-xl border border-dashed border-[#9fae98] bg-white p-6">
              <p className="font-semibold">Supabase ainda não configurado.</p>
              <p className="muted mt-1 text-sm">
                Defina <code>SUPABASE_URL</code> e <code>SUPABASE_SERVICE_ROLE_KEY</code> no arquivo <code>.env.local</code> e execute o script <code>supabase/schema.sql</code> para ativar o histórico e os relatórios.
              </p>
            </div>
          ) : (
            <>
              {/* Cards de métricas principais */}
              <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-2xl border border-[#d7decf] bg-white p-5">
                  <p className="text-xs font-semibold uppercase text-[#505c52]">Acertos / Total</p>
                  <p className="mt-2 flex items-center gap-2 text-3xl font-bold text-[#121b15]">
                    <CheckCircle2 size={22} className="text-[#274c35]" aria-hidden="true" />
                    {relatorio.totalAcertos}/{relatorio.totalQuestoesRespondidas}
                  </p>
                </div>

                <div className="rounded-2xl border border-[#d7decf] bg-white p-5">
                  <p className="text-xs font-semibold uppercase text-[#505c52]">Aproveitamento</p>
                  <p className="mt-2 flex items-center gap-2 text-3xl font-bold text-[#274c35]">
                    <Trophy size={22} aria-hidden="true" />
                    {relatorio.percentualGeral}%
                  </p>
                </div>

                <div className="rounded-2xl border border-[#d7decf] bg-white p-5">
                  <p className="text-xs font-semibold uppercase text-[#505c52]">Simulados concluídos</p>
                  <p className="mt-2 text-3xl font-bold text-[#121b15]">
                    {relatorio.totalSimuladosConcluidos}
                  </p>
                </div>

                <div className="rounded-2xl border border-[#d7decf] bg-white p-5">
                  <p className="text-xs font-semibold uppercase text-[#505c52]">Tempo total</p>
                  <p className="mt-2 flex items-center gap-2 text-3xl font-bold text-[#121b15]">
                    <Clock size={22} className="text-[#274c35]" aria-hidden="true" />
                    {formatarDuracao(relatorio.tempoTotalSegundos)}
                  </p>
                </div>
              </div>

              {/* Desempenho por disciplina */}
              <div className="mt-10">
                <h2 className="text-2xl font-bold">Desempenho por disciplina</h2>
                {relatorio.porDisciplina.length === 0 ? (
                  <p className="muted mt-3">
                    Conclua seu primeiro simulado para ver o percentual de acerto por disciplina.
                  </p>
                ) : (
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {relatorio.porDisciplina.map((d) => (
                      <div key={d.disciplina} className="rounded-xl border border-[#d7decf] bg-white p-4">
                        <div className="flex items-center justify-between text-sm font-bold">
                          <span>{d.disciplina}</span>
                          <span className="text-[#274c35]">
                            {d.acertos}/{d.total} ({d.percentual}%)
                          </span>
                        </div>
                        <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-[#e5efd6]">
                          <div
                            className="h-full bg-[#274c35]"
                            style={{ width: `${d.percentual}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Histórico de simulados */}
              <div className="mt-10">
                <h2 className="text-2xl font-bold">Histórico de simulados</h2>
                {relatorio.historico.length === 0 ? (
                  <p className="muted mt-3">Nenhum simulado realizado até o momento.</p>
                ) : (
                  <div className="mt-4 overflow-x-auto rounded-2xl border border-[#d7decf] bg-white">
                    <table className="w-full border-collapse text-left text-sm">
                      <thead className="border-b border-[#d7decf] bg-[#f8faf5] text-xs uppercase text-[#505c52]">
                        <tr>
                          <th className="px-4 py-3">Simulado</th>
                          <th className="px-4 py-3">Data</th>
                          <th className="px-4 py-3">Acertos</th>
                          <th className="px-4 py-3">Tempo</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3"></th>
                        </tr>
                      </thead>
                      <tbody>
                        {relatorio.historico.map((s) => (
                          <tr key={s.id} className="border-b border-[#ecefe9] last:border-0">
                            <td className="px-4 py-3.5 font-semibold text-[#121b15]">{s.titulo}</td>
                            <td className="px-4 py-3.5 text-[#505c52]">
                              {new Date(s.iniciadoEm).toLocaleDateString('pt-BR')}
                            </td>
                            <td className="px-4 py-3.5 font-semibold">
                              {s.status === 'concluido'
                                ? `${s.acertos}/${s.totalQuestoes} (${Math.round(s.percentualAcerto)}%)`
                                : `0/${s.totalQuestoes}`}
                            </td>
                            <td className="px-4 py-3.5 text-[#505c52]">
                              {formatarDuracao(s.tempoTotalSegundos)}
                            </td>
                            <td className="px-4 py-3.5">
                              <span
                                className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                                  s.status === 'concluido'
                                    ? 'bg-[#e5efd6] text-[#274c35]'
                                    : 'bg-[#fef3c7] text-[#92400e]'
                                }`}
                              >
                                {s.status === 'concluido' ? 'Concluído' : 'Em andamento'}
                              </span>
                            </td>
                            <td className="px-4 py-3.5 text-right">
                              <Link
                                href={`/estudos/simulado/${s.id}`}
                                className="inline-flex items-center gap-1 font-semibold text-[#274c35] underline underline-offset-4"
                              >
                                {s.status === 'concluido' ? 'Revisar' : 'Continuar'}
                                <ArrowRight size={14} aria-hidden="true" />
                              </Link>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}
        </section>
      </div>

      <footer className="bg-[#101b15] text-[#f4f5ee]">
        <div className="wrap flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <span className="logo">estud<span>AI</span></span>
          <SocialLinks />
        </div>
      </footer>
    </main>
  )
}
