'use client'

import { ArrowRight, Barcode, CreditCard, Lock } from 'lucide-react'
import { SiPix } from '@icons-pack/react-simple-icons'
import Link from 'next/link'
import { useState, type FormEvent } from 'react'
import Topo from '../Topo'
import { formatarPreco, produtoPadrao } from '../lib/products'

const fieldClass = 'mt-2 block w-full rounded-md border border-[#aab5a8] bg-white px-4 py-3 text-base'

export default function Checkout() {
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [confirmaEmail, setConfirmaEmail] = useState('')
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function irParaPagamento(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErro('')
    if (email.trim().toLowerCase() !== confirmaEmail.trim().toLowerCase()) {
      setErro('Os e-mails não são iguais. Confira, pois é nele que você receberá o acesso.')
      return
    }
    setEnviando(true)
    try {
      const resposta = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nome, email }),
      })
      const dados = await resposta.json().catch(() => ({}))
      if (!resposta.ok || !dados.url) throw new Error(dados.erro ?? 'Falha ao iniciar o pagamento.')
      window.location.assign(dados.url)
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Falha ao iniciar o pagamento.')
      setEnviando(false)
    }
  }

  return (
    <main className="min-h-screen">
      <Topo><Link href="/" className="outlineBtn">Voltar ao início</Link></Topo>
      <section className="wrap py-14">
        <h1 className="!text-5xl">Comprar acesso</h1>
        <p className="muted max-w-xl">Informe seus dados e finalize o pagamento no ambiente seguro do Mercado Pago. Depois de aprovado, você recebe por e-mail o link para criar seu acesso.</p>
        <div className="mt-8 grid items-start gap-6 md:grid-cols-[1.4fr_1fr]">
          <form onSubmit={irParaPagamento} className="grid gap-5 rounded-xl border border-[#c8d0c4] bg-white p-6 sm:p-8">
            <h2 className="text-2xl font-bold">Dados do estudante</h2>
            <label>Nome completo
              <input className={fieldClass} value={nome} onChange={(e) => setNome(e.target.value)} autoComplete="name" required minLength={2} maxLength={100} />
            </label>
            <label>E-mail
              <input className={fieldClass} type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
              <small className="mt-1 block text-[#505c52]">Seu acesso será enviado para este e-mail.</small>
            </label>
            <label>Confirme o e-mail
              <input className={fieldClass} type="email" value={confirmaEmail} onChange={(e) => setConfirmaEmail(e.target.value)} autoComplete="off" onPaste={(e) => e.preventDefault()} required />
            </label>
            {erro && <p role="alert" className="rounded-md bg-[#fbe9e7] px-4 py-3 text-[#8a2b1d]">{erro}</p>}
            <button type="submit" disabled={enviando} className="primary !mt-1 justify-center disabled:opacity-60">
              {enviando ? 'Abrindo o Mercado Pago…' : <>Ir para o pagamento <ArrowRight size={18} aria-hidden="true" /></>}
            </button>
            <p className="flex items-center gap-2 text-sm text-[#505c52]"><Lock size={15} aria-hidden="true" />Você escolhe a forma de pagamento na próxima etapa. Não guardamos dados de cartão.</p>
          </form>
          <aside className="rounded-xl bg-[#19251e] p-7 text-white">
            <h2 className="text-xl font-bold">Resumo do pedido</h2>
            <p className="mt-5 text-[#d6ded4]">{produtoPadrao.nome}</p>
            <ul className="my-5 flex flex-wrap gap-x-5 gap-y-2 text-sm text-[#d6ded4]">
              <li className="flex items-center gap-2"><SiPix size={15} aria-hidden="true" />Pix</li>
              <li className="flex items-center gap-2"><CreditCard size={15} aria-hidden="true" />Cartão</li>
              <li className="flex items-center gap-2"><Barcode size={15} aria-hidden="true" />Boleto</li>
            </ul>
            <div className="flex items-center justify-between border-t border-[#586854] pt-5"><span>Total</span><strong className="text-3xl text-[#d0f66a]">{formatarPreco(produtoPadrao.preco)}</strong></div>
          </aside>
        </div>
      </section>
    </main>
  )
}
