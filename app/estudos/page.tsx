import { UserButton } from '@clerk/nextjs'
import { currentUser } from '@clerk/nextjs/server'
import { ArrowRight, BarChart3, CheckCircle2, Clock, FileUp, Mail, MessageCircle } from 'lucide-react'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import SocialLinks from '../SocialLinks'
import Topo from '../Topo'
import { temAcesso, type MetadadosAluno } from '../lib/acesso'
import { materiais, situacoesDeSuporte } from '../lib/area'
import { formatarDuracao, obterRelatorioAluno } from '../lib/relatorios'

export const metadata = { title: 'Área do estudante | EstudAI' }

export default async function Estudos() {
  const usuario = await currentUser()
  if (!usuario) redirect('/entrar')

  const meta = usuario.publicMetadata as MetadadosAluno
  const liberado = temAcesso(meta)
  const nome = usuario.firstName ?? 'estudante'

  if (!liberado) {
    return (
      <main className="min-h-screen">
        <Topo><UserButton /></Topo>
        <section className="wrap py-16">
          <h1 className="!text-5xl">Seu acesso não está ativo</h1>
          <p className="muted mt-2 max-w-xl text-lg">
            Não encontramos um pagamento aprovado para {usuario.primaryEmailAddress?.emailAddress ?? 'esta conta'}.
            Se você já pagou, o Pix e o boleto podem levar algum tempo para confirmar.
          </p>
          <Link href="/checkout" className="primary">Comprar acesso <ArrowRight size={18} aria-hidden="true" /></Link>
          <SuporteCanais />
        </section>
      </main>
    )
  }

  const validade = meta.acessoAte
    ? `Acesso até ${new Date(meta.acessoAte).toLocaleDateString('pt-BR')}`
    : 'Acesso sem data de expiração'

  const relatorio = await obterRelatorioAluno(usuario.id)

  return (
    <main className="min-h-screen flex flex-col">
      <Topo>
        <span className="hidden text-sm text-[#ccd3ca] sm:inline">{usuario.primaryEmailAddress?.emailAddress}</span>
        <UserButton />
      </Topo>

      <div className="flex-1">
        <section className="wrap pt-14 pb-6">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              <h1 className="!text-5xl">Olá, {nome}.</h1>
              <p className="muted mt-2 flex items-center gap-2 text-lg">
                <span className="statusDot" aria-hidden="true" />
                {validade}
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/estudos/praticar" className="primary !mt-0">
                <FileUp size={18} aria-hidden="true" />
                Novo simulado por edital
              </Link>
              <Link href="/estudos/relatorios" className="outlineBtn !border-[#7c8979] !text-[#121b15] inline-flex items-center gap-2 !py-3">
                <BarChart3 size={18} aria-hidden="true" />
                Ver relatório
              </Link>
            </div>
          </div>
        </section>

        <section className="wrap py-8" aria-labelledby="materiais">
          <h2 id="materiais" className="text-3xl font-bold tracking-tight">Seus materiais</h2>
          <ul className="mt-5 border-t border-[#b9c2b4]">
            {materiais.map(({ titulo, descricao, icone: Icone, status, href }) => (
              <li key={titulo} className="flex items-center gap-4 border-b border-[#b9c2b4] py-5">
                <span className="symbol" aria-hidden="true"><Icone size={22} /></span>
                <div className="min-w-0 flex-1">
                  <h3 className="!my-0 !text-xl">{titulo}</h3>
                  <p className="muted mt-1">{descricao}</p>
                </div>
                {status === 'disponivel' && href ? (
                  <Link href={href} className="primary !mt-0 !py-2.5">Abrir <ArrowRight size={16} aria-hidden="true" /></Link>
                ) : (
                  <span className="shrink-0 rounded-full bg-[#e5efd6] px-3 py-1 text-sm font-semibold text-[#365634]">Em preparo</span>
                )}
              </li>
            ))}
          </ul>
        </section>

        <section className="wrap py-8" aria-labelledby="progresso">
          <div className="flex items-center justify-between gap-4">
            <h2 id="progresso" className="text-3xl font-bold tracking-tight">Seu progresso</h2>
            {relatorio.totalQuestoesRespondidas > 0 && (
              <Link href="/estudos/relatorios" className="text-sm font-semibold underline underline-offset-4">
                Abrir relatório completo
              </Link>
            )}
          </div>

          {relatorio.totalQuestoesRespondidas === 0 ? (
            <div className="mt-5 max-w-2xl rounded-xl border border-dashed border-[#9fae98] p-6">
              <p className="muted">
                Seu progresso por disciplina vai aparecer aqui depois do primeiro simulado concluído.
              </p>
              <Link href="/estudos/praticar" className="mt-4 inline-flex items-center gap-2 font-semibold text-[#274c35] underline underline-offset-4">
                Enviar edital e gerar questões <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          ) : (
            <div className="mt-5 grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-[#d7decf] bg-[#fbfcf7] p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#505c52]">Aproveitamento geral</p>
                <p className="mt-2 flex items-baseline gap-2 text-3xl font-bold text-[#121b15]">
                  <CheckCircle2 size={22} className="text-[#365634]" aria-hidden="true" />
                  {relatorio.percentualGeral}%
                </p>
                <p className="muted mt-1 text-sm">
                  {relatorio.totalAcertos} de {relatorio.totalQuestoesRespondidas} questões acertadas
                </p>
              </div>

              <div className="rounded-xl border border-[#d7decf] bg-[#fbfcf7] p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#505c52]">Simulados concluídos</p>
                <p className="mt-2 text-3xl font-bold text-[#121b15]">{relatorio.totalSimuladosConcluidos}</p>
                <p className="muted mt-1 text-sm">
                  {relatorio.porDisciplina.length} disciplina(s) praticada(s)
                </p>
              </div>

              <div className="rounded-xl border border-[#d7decf] bg-[#fbfcf7] p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#505c52]">Tempo de prática</p>
                <p className="mt-2 flex items-baseline gap-2 text-3xl font-bold text-[#121b15]">
                  <Clock size={22} className="text-[#365634]" aria-hidden="true" />
                  {formatarDuracao(relatorio.tempoTotalSegundos)}
                </p>
                <p className="muted mt-1 text-sm">Somatório dos simulados finalizados</p>
              </div>
            </div>
          )}
        </section>

        <section className="wrap py-8 pb-16" aria-labelledby="suporte">
          <h2 id="suporte" className="text-3xl font-bold tracking-tight">Suporte</h2>
          <div className="mt-5 grid gap-8 md:grid-cols-2">
            <div>
              <p className="muted">Fale com a gente se tiver:</p>
              <ul className="mt-3 grid list-disc gap-1 pl-5">
                {situacoesDeSuporte.map((s) => <li key={s}>{s}</li>)}
              </ul>
            </div>
            <SuporteCanais />
          </div>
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

function SuporteCanais() {
  const email = process.env.NEXT_PUBLIC_SUPORTE_EMAIL
  const whatsapp = process.env.NEXT_PUBLIC_SUPORTE_WHATSAPP?.replace(/\D/g, '')
  const msg = process.env.NEXT_PUBLIC_SUPORTE_WHATSAPP_MENSAGEM ?? 'Olá! Preciso de ajuda com a plataforma EstudAI.'
  if (!email && !whatsapp) return null
  return (
    <div className="mt-6 grid content-start gap-3 md:mt-0">
      {email && (
        <a
          className="outlineBtn !border-[#7c8979] !text-[#121b15] inline-flex items-center gap-3 !py-3"
          href={`mailto:${email}`}
        >
          <Mail size={18} aria-hidden="true" />
          {email}
        </a>
      )}
      {whatsapp && (
        <a
          className="outlineBtn !border-[#7c8979] !text-[#121b15] inline-flex items-center gap-3 !py-3"
          href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(msg)}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          <MessageCircle size={18} aria-hidden="true" />
          Conversar no WhatsApp
        </a>
      )}
    </div>
  )
}
