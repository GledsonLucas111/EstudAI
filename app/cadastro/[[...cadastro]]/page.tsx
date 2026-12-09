import { SignUp } from '@clerk/nextjs'
import Link from 'next/link'
import Topo from '../../Topo'

// Esta tela é aberta pelo link do e-mail de convite enviado após o pagamento.
export default function Cadastro() {
  return (
    <main className="min-h-screen">
      <Topo><Link href="/" className="outlineBtn">Voltar ao início</Link></Topo>
      <section className="wrap grid place-items-center gap-6 py-14">
        <SignUp fallbackRedirectUrl="/estudos" />
        <p className="muted max-w-md text-center">O cadastro é liberado pelo link enviado ao seu e-mail após a confirmação do pagamento. Já tem conta? <Link className="underline underline-offset-4" href="/entrar">Entrar</Link></p>
      </section>
    </main>
  )
}