import { SignIn } from '@clerk/nextjs'
import Link from 'next/link'
import Topo from '../../Topo'

export default function Entrar() {
  return (
    <main className="min-h-screen">
      <Topo><Link href="/" className="outlineBtn">Voltar ao início</Link></Topo>
      <section className="wrap grid place-items-center gap-6 py-14">
        <SignIn fallbackRedirectUrl="/estudos" />
        <p className="muted">Ainda não tem acesso? <Link className="underline underline-offset-4" href="/checkout">Comprar acesso</Link></p>
      </section>
    </main>
  )
}