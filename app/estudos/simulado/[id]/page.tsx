import { UserButton } from '@clerk/nextjs'
import { currentUser } from '@clerk/nextjs/server'
import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import Topo from '../../../Topo'
import { temAcesso, type MetadadosAluno } from '../../../lib/acesso'
import SimuladoClient from './SimuladoClient'

export const metadata = { title: 'Simulado | EstudAI' }

export default async function SimuladoPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const usuario = await currentUser()
  if (!usuario) redirect('/entrar')

  const meta = usuario.publicMetadata as MetadadosAluno
  if (!temAcesso(meta)) redirect('/estudos')

  const { id } = await params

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
        <SimuladoClient simuladoId={id} />
      </div>
    </main>
  )
}
