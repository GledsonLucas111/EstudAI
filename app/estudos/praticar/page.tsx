import { UserButton } from '@clerk/nextjs'
import { currentUser } from '@clerk/nextjs/server'
import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import SocialLinks from '../../SocialLinks'
import Topo from '../../Topo'
import { temAcesso, type MetadadosAluno } from '../../lib/acesso'
import PraticarClient from './PraticarClient'

export const metadata = { title: 'Estudar por edital | EstudAI' }

export default async function PraticarPage() {
  const usuario = await currentUser()
  if (!usuario) redirect('/entrar')

  const meta = usuario.publicMetadata as MetadadosAluno
  if (!temAcesso(meta)) redirect('/estudos')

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
        <PraticarClient />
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
